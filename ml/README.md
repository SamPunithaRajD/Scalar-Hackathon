# Tamil speech recognition: data, benchmark and fine-tuning

Everything here runs on a laptop CPU. Nothing is sent to an external service: the dataset is downloaded once from
Mozilla Data Collective, and every model runs locally through faster-whisper (CTranslate2) or PyTorch.

Datasets, model weights, caches and run outputs live outside the repository. The examples use `D:/FoundationSpeech-ML`.

## Setup

```bash
python -m venv D:/FoundationSpeech-ML/.venv
D:/FoundationSpeech-ML/.venv/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
D:/FoundationSpeech-ML/.venv/Scripts/pip install transformers peft accelerate jiwer soundfile pandas tqdm av ctranslate2 faster-whisper sentencepiece psutil
export HF_HOME=D:/FoundationSpeech-ML/cache/hf
```

## 1. Download Common Voice Tamil

The API key is read from the `MDC_API_KEY` environment variable. It is never written to disk by these scripts.

```bash
python download_dataset.py --out D:/FoundationSpeech-ML/datasets/common_voice_ta
```

The data is Common Voice Tamil 27.0 (CC0). Its terms forbid trying to identify speakers, and that applies to any use of it.

## 2. Prepare

```bash
python prepare.py --dataset D:/FoundationSpeech-ML/datasets/common_voice_ta/cv-corpus-27.0-2026-09-11/ta \
  --out D:/FoundationSpeech-ML/datasets/cv_ta_prepared
```

The script:

- Keeps the official train, dev and test splits.
- Drops clips that have:
  - an empty sentence;
  - no Tamil letters;
  - Latin letters;
  - missing audio;
  - a duration outside 0.5–30 s.
- Removes leakage: drops any train clip whose speaker or sentence also appears in dev or test, and any dev clip that overlaps test.
- Converts audio to 16 kHz mono WAV.
- Samples seeded, speaker-capped subsets (seed 13).

| Split | Rows | Kept | Speakers | Hours | Subset used |
|---|---|---|---|---|---|
| train | 46,529 | 45,612 | 22 | 82.1 | 880 clips, 22 speakers (40 per speaker) |
| dev | 12,168 | 12,146 | 33 | 19.3 | 150 clips, 33 speakers |
| test | 12,241 | 12,186 | 596 | 19.3 | 600 clips, 381 speakers (at most 5 per speaker) |

The official splits already had no speaker or sentence overlap, so the leakage step removed nothing. The test subset is
used only for final measurement. Training decisions use the dev subset.

## 3. Benchmark

```bash
python evaluate.py --model small --manifest D:/FoundationSpeech-ML/datasets/cv_ta_prepared/test_subset.jsonl \
  --out D:/FoundationSpeech-ML/runs/bench_whisper_small.json --threads 4
python export.py --model vasista22/whisper-tamil-small --out D:/FoundationSpeech-ML/models/whisper-tamil-small-vasista22-ct2
python evaluate.py --model D:/FoundationSpeech-ML/models/whisper-tamil-small-vasista22-ct2 \
  --manifest D:/FoundationSpeech-ML/datasets/cv_ta_prepared/test_subset.jsonl \
  --out D:/FoundationSpeech-ML/runs/bench_vasista22.json --threads 4
python error_report.py --baseline D:/FoundationSpeech-ML/runs/bench_whisper_small.json \
  --candidate D:/FoundationSpeech-ML/runs/bench_vasista22.json --recordings ../recordings \
  --baseline-model <faster-whisper-small snapshot dir> --candidate-model D:/FoundationSpeech-ML/models/whisper-tamil-small-vasista22-ct2 \
  --out D:/FoundationSpeech-ML/runs/error_report.json
```

Decoding settings were the same for both models:

- int8 on CPU;
- beam size 5;
- language forced to `ta`;
- VAD filter on;
- no conditioning on previous text.

Text is NFC-normalised, lower-cased and stripped of punctuation before scoring.

### Results: 600 test clips, 381 speakers, 59.8 minutes of audio

| Model | CER | WER | Per-speaker mean CER | Real-time factor | Size (int8) |
|---|---|---|---|---|---|
| Whisper small (`Systran/faster-whisper-small`) | 0.202 | 0.702 | 0.219 | 1.08 | 486 MB |
| `vasista22/whisper-tamil-small` | **0.072** | **0.356** | **0.077** | 0.99 | 253 MB |

How the numbers were measured:

- The real-time factor is compute time divided by audio time, with 4 threads on an i7-1260P. Both models ran at the same time, so each was competing for the CPU.
- Each model returned no output on 2 clips.
- vasista22 had a lower CER on 540 of the 600 clips and a higher CER on 21; the rest tied.

Why WER is much higher than CER: Tamil words are long and agglutinative. One wrong suffix or a split compound counts as
a whole wrong word.

### Typical errors

Whisper small mishears consonants and invents words:

| Spoken | Whisper small heard |
|---|---|
| பேருந்து போகிறது | பீழுந்தப் போக்கிறாயிற்கும் |
| அவளை எனக்குத் தெரியும் | இது முன்னுக்கும் செய்துகொண்டும் செய்துகொண்டும் |

It also confuses ள with ல: மகளிடம் becomes மகலிடம், and மகள் becomes மகல்.

vasista22's remaining errors are mostly about how written Tamil joins words:

- It drops the doubled sandhi consonant, writing இந்தக் and அந்தக் as இந்த and அந்த.
- It sometimes leaves out short particles and auxiliaries such as தான், கொண்டே and விட்டார்.
- It joins or splits compounds differently from the reference: ஒரு வேலை becomes ஒருவேளை, and காரியக் கேடு becomes காரியகேடு.

A few of these are judgement calls, not real mistakes. It also hallucinated once on an unclear clip, hearing அவளை எனக்குத் தெரியும் as குடும்ப கார்ப்.

### Colloquial recordings (12 Tamil clips recorded by the team, one speaker)

vasista22 keeps the spoken register instead of turning it into formal Tamil:

| Spoken | Whisper small | vasista22 |
|---|---|---|
| நான் நாளைக்கு டாக்டர பாக்கணும் | நான் நாளைக்கு டாப்டரா பார்க்கவேண்டும் | நான் நாளைக்கு டாக்டரை பாக்கணும் |
| அம்மாவுக்கு போன் பண்ணணும் | அம்மாவுக்குப் பண்ணனோ | அம்மாவுக்கு போன் பண்ணணும் |
| என் phone charge இல்ல | என்னுடைய போன்றில் சார்ஜி இல்லை | என்னோட போன்ல சார்ஜ் இல்ல |
| வலி... இங்க... கை | வலி, இங்கே, கை | வலி இங்க கை |

Results across all 12 clips:

| | vasista22 | Whisper small |
|---|---|---|
| Exact matches | 5 | 0 |
| Worse than the other model | 2 | |

The two clips where vasista22 did worse:

- It added ஏன் at the end of பேசுங்க.
- It scored lower on the code-mixed sentence. Both models write English words in Tamil script (டாக்டர் அப்பாய்ன்மெண்ட்), so the CER for code-mixed references is inflated for both.

With one speaker and 12 clips, this check shows the pattern but proves nothing statistically.

## 4. Fine-tuning feasibility

```bash
python probe_training.py --base openai/whisper-small
```

The probe trained LoRA on the decoder with the encoder frozen.

| Measurement | Result |
|---|---|
| Training speed | 4.9 s per clip |
| Peak memory | 1.3 GB |
| One pass over 3,000 clips | about 4 hours |
| One pass over the full 45k-clip train split | about 63 hours |

A full run is not practical on this machine. The train split also has only 22 speakers, which limits what fine-tuning can add over a model already trained on several large Tamil corpora.

A small, time-bounded experiment that starts from vasista22:

```bash
python train.py --base vasista22/whisper-tamil-small \
  --train D:/FoundationSpeech-ML/datasets/cv_ta_prepared/train_subset.jsonl \
  --dev D:/FoundationSpeech-ML/datasets/cv_ta_prepared/dev_subset.jsonl \
  --out D:/FoundationSpeech-ML/runs/lora_vasista22 --epochs 1 --lr 3e-4 --eval-every 20 --dev-limit 60 --max-minutes 80
python export.py --model vasista22/whisper-tamil-small --adapter D:/FoundationSpeech-ML/runs/lora_vasista22 \
  --out D:/FoundationSpeech-ML/models/whisper-tamil-small-vasista22-lora-ct2
```

The adapter is kept only if it improves dev CER. Only then is it measured on the same test subset.

The experiment covered 880 training clips from 22 speakers, with 3.2M trainable parameters (1.3% of the model). Results on 60 dev clips (greedy decoding):

| Optimiser step | Train loss | Dev CER |
|---|---|---|
| 0 (vasista22, no training) | — | **0.0318** |
| 10 | 0.632 | — |
| 20 | 0.418 | 0.0373 |
| 30 | 0.141 | — |

The run was interrupted three times, by standby or a restart of the machine, and never reached its planned 55 steps.
Two attempts that reached step 20 gave identical numbers (fixed seed). Training loss fell quickly while dev CER rose,
which points to overfitting on 22 speakers. No checkpoint beat the untrained model on dev. The adapter was therefore
not exported and not evaluated on the test subset, and the reported test results are for vasista22 as published.
More speaker diversity would be needed for fine-tuning to help: the full train split still has only 22 speakers.
The likely sources are Common Voice validated clips outside the official splits, or other Tamil corpora.

## Model choice

`vasista22/whisper-tamil-small` is the recommended Tamil model:

- Its CER is about a third of stock Whisper small's: 0.072 against 0.202.
- It is about half the size on disk, at the same CPU speed.
- It keeps colloquial forms (பாக்கணும், இல்ல, இங்க). That matters for FoundationSpeech, where users speak, not read.

Its model card lists the training data: IISc-MILE, ULCA, Shrutilipi, the Microsoft Indian-language corpus, FLEURS and Babel.
Common Voice was used for evaluation only, so this Common Voice test result is not contaminated. Its FLEURS scores would be, which is why FLEURS is not used here.

## Limitations

- **The test set reads, it doesn't converse.** Common Voice is read speech, often literary sentences. Conversational and impaired speech will score worse.
- **Nothing here is tested on aphasic speech.** No aphasic speech was used for training or evaluation, and none of these numbers say anything clinical.
- **Code-mixed speech is scored against the wrong script.** Both models write English words in Tamil script, so references in Latin script are penalised.
- **IndicConformer (`ai4bharat/indic-conformer-600m-multilingual`) was not tested.** It is gated behind a Hugging Face access agreement.
- **Speed figures cover this machine only.** They were measured on one CPU with two processes sharing it.

## Running a model

```bash
python tamil_asr.py --model D:/FoundationSpeech-ML/models/whisper-tamil-small-vasista22-ct2 clip.wav
```

To use the model in the app, copy the CTranslate2 folder to `./models/tamil`, or point `FSA_TAMIL_MODEL_DIR` at it. Tamil
requests then use it, and English keeps the default Whisper model.

## English benchmark

```bash
python prepare_librispeech.py --dataset D:/FoundationSpeech-ML/datasets/librispeech/LibriSpeech/test-clean \
  --out D:/FoundationSpeech-ML/datasets/librispeech/test_clean_1000.jsonl
python evaluate.py --model small --language en --threads 4 \
  --manifest D:/FoundationSpeech-ML/datasets/librispeech/test_clean_1000.jsonl \
  --normalizer <openai/whisper-small snapshot>/normalizer.json --out D:/FoundationSpeech-ML/runs/en_small.json
```

The test set is LibriSpeech test-clean (CC BY 4.0), with 25 clips from each of its 40 speakers: 1,000 clips, 2.23 hours. Scores use Whisper's English normaliser.

| Model | WER | CER | Per-speaker WER | Real-time factor | p50 per clip | Size |
|---|---|---|---|---|---|---|
| Whisper base | 4.46% | 1.61% | 4.70% | 0.38 | 2.8 s | 148 MB |
| Whisper small | **2.97%** | **0.99%** | **3.10%** | 0.70 | 4.2 s | 486 MB |

The app keeps Whisper small for English.

LibriSpeech has no accent information, so Indian English is not reported separately.

## Validation scripts

- `audit_tamil.py`: checks that the Tamil test clips come only from the official test split, with no speaker or sentence overlap with training or dev, and breaks down ties.
- `language_check.py`: Whisper language detection on the recording sheet, against what was actually said.
- `api_latency.py`: times the running app's transcription endpoint.
- `evidence.py` and `evidence_tables.py`: collect the measured results into `docs/evidence/`.
- `../backend/evaluation/score_intent.py`: scores IntentBridge on labelled cases, covering coverage, correctness, clarification, rejection and latency.

`docs/EVIDENCE.md` summarises all measured results.
