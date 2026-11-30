import argparse
import json
import os
import time

import psutil
import torch
from peft import LoraConfig, get_peft_model
from transformers import WhisperForConditionalGeneration, WhisperProcessor

from train import TARGETS


def main() -> None:
    parser = argparse.ArgumentParser(description="Measure LoRA training speed and memory for Whisper on this machine.")
    parser.add_argument("--base", default="openai/whisper-small")
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--steps", type=int, default=4)
    parser.add_argument("--seconds", type=float, default=5.5, help="Typical clip length")
    parser.add_argument("--threads", type=int, default=12)
    args = parser.parse_args()

    torch.set_num_threads(args.threads)
    process = psutil.Process(os.getpid())
    processor = WhisperProcessor.from_pretrained(args.base, language="ta", task="transcribe")
    model = WhisperForConditionalGeneration.from_pretrained(args.base)
    for parameter in model.parameters():
        parameter.requires_grad = False
    model = get_peft_model(model, LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules=TARGETS))
    encoder = model.get_base_model().model.encoder
    optimizer = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=1e-3)

    audio = [torch.randn(int(args.seconds * 16000)).numpy() * 0.05 for _ in range(args.batch)]
    labels = processor.tokenizer(["நான் நேற்று என் மகளிடம் பேச விரும்பினேன் என்று சொன்னேன்"] * args.batch, return_tensors="pt").input_ids[:, 1:]
    timings, peak = [], 0
    for _ in range(args.steps):
        started = time.time()
        features = processor.feature_extractor(audio, sampling_rate=16000, return_tensors="pt").input_features
        with torch.no_grad():
            hidden = encoder(features).last_hidden_state
        model(encoder_outputs=(hidden,), labels=labels).loss.backward()
        optimizer.step()
        optimizer.zero_grad()
        timings.append(time.time() - started)
        peak = max(peak, process.memory_info().rss)
    steady = timings[1:] or timings
    per_clip = sum(steady) / len(steady) / args.batch
    print(json.dumps({
        "batch": args.batch,
        "seconds_per_micro_batch": round(sum(steady) / len(steady), 1),
        "seconds_per_clip": round(per_clip, 2),
        "peak_rss_gb": round(peak / 1e9, 2),
        "estimated_minutes_for_3000_clips_one_epoch": round(per_clip * 3000 / 60),
        "estimated_hours_for_full_train_split_one_epoch": round(per_clip * 46000 / 3600, 1),
    }, indent=1))


if __name__ == "__main__":
    main()
