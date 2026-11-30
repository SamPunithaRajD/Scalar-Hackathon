import argparse
import json
import pathlib
import random
import time

import jiwer
import soundfile
import torch
from peft import LoraConfig, get_peft_model
from transformers import GenerationConfig, WhisperForConditionalGeneration, WhisperProcessor

from text_norm import for_scoring

TARGETS = r".*decoder\.layers\.\d+\.(self_attn\.(q_proj|v_proj|out_proj)|encoder_attn\.(q_proj|v_proj|out_proj)|fc1|fc2)"


def load(path: pathlib.Path, limit: int | None = None) -> list[dict]:
    rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return rows[:limit] if limit else rows


class Batcher:
    def __init__(self, processor: WhisperProcessor):
        self.processor = processor
        self.start = processor.tokenizer.convert_tokens_to_ids("<|startoftranscript|>")

    def features(self, rows: list[dict]) -> torch.Tensor:
        audio = [soundfile.read(row["wav"], dtype="float32")[0] for row in rows]
        return self.processor.feature_extractor(audio, sampling_rate=16000, return_tensors="pt").input_features

    def labels(self, rows: list[dict]) -> torch.Tensor:
        tokens = self.processor.tokenizer([row["text"] for row in rows], padding=True, return_tensors="pt")
        labels = tokens.input_ids.masked_fill(tokens.attention_mask == 0, -100)
        return labels[:, 1:] if (labels[:, 0] == self.start).all() else labels


@torch.no_grad()
def dev_cer(model, batcher: Batcher, rows: list[dict], batch_size: int) -> float:
    model.eval()
    refs, hyps = [], []
    for i in range(0, len(rows), batch_size):
        chunk = rows[i:i + batch_size]
        generated = model.generate(input_features=batcher.features(chunk), language="ta", task="transcribe", max_new_tokens=160)
        hyps += batcher.processor.batch_decode(generated, skip_special_tokens=True)
        refs += [row["text"] for row in chunk]
    model.train()
    return round(jiwer.cer([for_scoring(r) for r in refs], [for_scoring(h) for h in hyps]), 4)


def main() -> None:
    parser = argparse.ArgumentParser(description="LoRA fine-tuning of the Whisper decoder on prepared Common Voice Tamil clips (CPU friendly).")
    parser.add_argument("--base", default="openai/whisper-small")
    parser.add_argument("--generation-config", default="openai/whisper-small", help="Used when the base model's generation config predates language selection")
    parser.add_argument("--train", type=pathlib.Path, required=True)
    parser.add_argument("--dev", type=pathlib.Path, required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--epochs", type=float, default=1.0)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--accum", type=int, default=2)
    parser.add_argument("--lr", type=float, default=1e-3)
    parser.add_argument("--rank", type=int, default=16)
    parser.add_argument("--warmup", type=int, default=20)
    parser.add_argument("--eval-every", type=int, default=50, help="Optimiser steps between dev evaluations")
    parser.add_argument("--dev-limit", type=int, default=60)
    parser.add_argument("--max-minutes", type=float, default=0, help="Stop cleanly after this many minutes (0 = no limit)")
    parser.add_argument("--threads", type=int, default=12)
    parser.add_argument("--seed", type=int, default=13)
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    torch.set_num_threads(args.threads)
    random.seed(args.seed)

    processor = WhisperProcessor.from_pretrained(args.base, language="ta", task="transcribe")
    model = WhisperForConditionalGeneration.from_pretrained(args.base)
    if not hasattr(model.generation_config, "lang_to_id"):
        model.generation_config = GenerationConfig.from_pretrained(args.generation_config)
    model.generation_config.forced_decoder_ids = None
    model.config.forced_decoder_ids = None
    for parameter in model.parameters():
        parameter.requires_grad = False
    model = get_peft_model(model, LoraConfig(r=args.rank, lora_alpha=args.rank * 2, lora_dropout=0.05, target_modules=TARGETS))
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    encoder = model.get_base_model().model.encoder

    batcher = Batcher(processor)
    train_rows = load(args.train)
    dev_rows = load(args.dev, args.dev_limit)
    micro_batches = int(len(train_rows) * args.epochs) // args.batch
    steps = max(1, micro_batches // args.accum)
    optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=args.lr, weight_decay=0.01)
    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lambda s: min(1.0, (s + 1) / args.warmup) * max(0.0, 1 - s / steps))

    args.out.mkdir(parents=True, exist_ok=True)
    history = {"config": {k: str(v) for k, v in vars(args).items()}, "trainable_parameters": trainable, "total_parameters": total,
               "train_clips": len(train_rows), "planned_steps": steps, "log": []}
    print(f"trainable {trainable:,} of {total:,} parameters; {len(train_rows)} clips; {steps} optimiser steps planned", flush=True)

    started = time.time()
    best = dev_cer(model, batcher, dev_rows, args.batch)
    history["log"].append({"step": 0, "dev_cer": best, "minutes": 0})
    print(f"step 0 dev_cer={best}", flush=True)
    model.save_pretrained(args.out)

    model.train()
    order, cursor, step, running = [], 0, 0, []
    stopped_early = False
    while step < steps:
        for _ in range(args.accum):
            if cursor + args.batch > len(order):
                order, cursor = random.sample(train_rows, len(train_rows)), 0
            chunk = order[cursor:cursor + args.batch]
            cursor += args.batch
            features, labels = batcher.features(chunk), batcher.labels(chunk)
            with torch.no_grad():
                hidden = encoder(features).last_hidden_state
            loss = model(encoder_outputs=(hidden,), labels=labels).loss / args.accum
            loss.backward()
            running.append(loss.item() * args.accum)
        torch.nn.utils.clip_grad_norm_([p for p in model.parameters() if p.requires_grad], 1.0)
        optimizer.step()
        scheduler.step()
        optimizer.zero_grad()
        step += 1
        minutes = (time.time() - started) / 60
        if step % 10 == 0:
            print(f"step {step}/{steps} loss={sum(running) / len(running):.3f} {minutes:.1f} min", flush=True)
        out_of_time = args.max_minutes and minutes >= args.max_minutes
        if step % args.eval_every == 0 or step == steps or out_of_time:
            cer = dev_cer(model, batcher, dev_rows, args.batch)
            history["log"].append({"step": step, "train_loss": round(sum(running) / len(running), 4), "dev_cer": cer, "minutes": round(minutes, 1)})
            running = []
            print(f"step {step} dev_cer={cer} (best {best})", flush=True)
            if cer < best:
                best = cer
                model.save_pretrained(args.out)
            (args.out / "history.json").write_text(json.dumps(history, indent=1), encoding="utf-8")
        if out_of_time:
            stopped_early = True
            break

    history.update(best_dev_cer=best, steps_completed=step, stopped_on_time_budget=stopped_early,
                   minutes=round((time.time() - started) / 60, 1))
    (args.out / "history.json").write_text(json.dumps(history, indent=1), encoding="utf-8")
    print(json.dumps({k: v for k, v in history.items() if k != "log"}, indent=1))


if __name__ == "__main__":
    main()
