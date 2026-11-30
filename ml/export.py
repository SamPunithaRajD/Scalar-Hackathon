import argparse
import pathlib
import shutil

import ctranslate2
from transformers import WhisperFeatureExtractor, WhisperForConditionalGeneration, WhisperTokenizerFast


def main() -> None:
    parser = argparse.ArgumentParser(description="Convert a Whisper model (optionally with a LoRA adapter) to CTranslate2 for faster-whisper.")
    parser.add_argument("--model", required=True, help="Hugging Face model id or directory")
    parser.add_argument("--adapter", type=pathlib.Path, help="LoRA adapter directory to merge first")
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--quantization", default="int8")
    parser.add_argument("--keep-hf", action="store_true", help="Keep the merged Hugging Face copy")
    args = parser.parse_args()

    model = WhisperForConditionalGeneration.from_pretrained(args.model)
    if args.adapter:
        from peft import PeftModel

        model = PeftModel.from_pretrained(model, args.adapter).merge_and_unload()

    merged = args.out.with_name(args.out.name + "-hf")
    model.save_pretrained(merged)
    WhisperTokenizerFast.from_pretrained(args.model).save_pretrained(merged)
    WhisperFeatureExtractor.from_pretrained(args.model).save_pretrained(merged)

    converter = ctranslate2.converters.TransformersConverter(str(merged), copy_files=["tokenizer.json", "preprocessor_config.json"])
    converter.convert(str(args.out), quantization=args.quantization, force=True)
    if not args.keep_hf:
        shutil.rmtree(merged)
    size = sum(f.stat().st_size for f in args.out.rglob("*") if f.is_file()) / 1e6
    print(f"Saved {args.out} ({size:.0f} MB, {args.quantization})")


if __name__ == "__main__":
    main()
