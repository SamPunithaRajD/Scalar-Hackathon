# FoundationSpeech evidence

Every figure here was measured on one laptop for this project, from files in `docs/evidence/`. The scripts that produced them are in `ml/` and `backend/evaluation/`.

These are general-speaker benchmarks on read speech. None of them is an aphasia-specific or clinical validation.

## Hardware and software

| | |
|---|---|
| CPU | Intel Core i7-1260P (4 performance + 8 efficiency cores), no GPU used |
| Memory | 16 GB |
| OS | Windows 11; the app runs in Docker |
| Inference | faster-whisper 1.2.1, CTranslate2 4.9.1, int8, 4 threads |
| Decoding | beam size 5, voice-activity filter on, no conditioning on previous text |

## Models

| Model | Revision | Size (int8) | Used for |
|---|---|---|---|
| Systran/faster-whisper-small | `536b066` | 486 MB | English speech |
| Systran/faster-whisper-base | `ebe41f7` | 148 MB | English comparison only |
| vasista22/whisper-tamil-small | `ac0d71c`, converted to CTranslate2 int8 | 253 MB | Tamil speech |

## Speech recognition results

| Language | Data | Model | Clips | Speakers | CER | WER | Per-speaker CER | Real-time factor |
|---|---|---|---|---|---|---|---|---|
| Tamil | Common Voice 27.0 test | Whisper small | 600 | 381 | 20.2% | 70.2% | 21.9% | 1.08 |
| Tamil | Common Voice 27.0 test | **vasista22** | 600 | 381 | **7.2%** | **35.6%** | **7.7%** | 0.99 |
| Tamil | Common Voice 27.0 dev | Whisper small | 150 | 33 | 17.6% | 63.9% | 19.1% | not comparable* |
| Tamil | Common Voice 27.0 dev | **vasista22** | 150 | 33 | **5.3%** | **29.6%** | **5.7%** | not comparable* |
| English | LibriSpeech test-clean | Whisper base | 1,000 | 40 | 1.6% | 4.5% | 2.1% | 0.38 |
| English | LibriSpeech test-clean | **Whisper small** | 1,000 | 40 | **1.0%** | **3.0%** | **1.4%** | 0.70 |

\* The dev runs shared the CPU with three other jobs, so their speed isn't comparable.

**How these were scored:**
- Error rates are pooled over all clips: total edits divided by total reference characters or words.
- Tamil text is normalised to Unicode NFC, lower-cased and stripped of punctuation before scoring. Tamil letters and vowel signs are kept.
- English uses Whisper's standard English normaliser, so written and spelled-out numbers count as the same. Basic English scores are slightly higher: base 5.1% and small 3.6% WER.

**Indian English was not measured.** The Svarah set needs a Hugging Face login that wasn't available.

### Is the Tamil test clean?

- All 600 test clips are from the official `test.tsv`.
- None of the test clips, and none of their speakers, appear in train or dev.
- No test sentence appears in the training or dev subsets.
- The test subset was sampled once (seed 13), at most 5 clips per speaker.
- The choice of vasista22 was confirmed on dev, so it doesn't rest on test results.
- The LoRA fine-tuning runs used only the train and dev subsets. Fine-tuning made dev CER worse (3.2% before, 3.7% at step 20), so it wasn't used.
- vasista22's authors list Common Voice as evaluation-only data. Overlap between Common Voice sentence text and their other training corpora hasn't been checked.

Clip by clip, vasista22 was better on 540 clips and worse on 21. The other 39 tied:

| Tie type | Clips |
|---|---|
| Both perfect | 9 |
| Identical text with the same errors | 9 |
| Different text, same error rate | 19 |
| Both empty | 2 |

## IntentBridge

Sixty labelled cases were written before the scorer was run. They cover:
- Tamil, English and romanised Tamil;
- cases where the correct answer is a question;
- input that should be rejected;
- known traps, such as "aama" (yes) against "amma" (mother), "kaalai" (morning) against "kaal" (leg), and "valid" against வலி (pain).

**What counts as correct:**
- **Coverage** counts any answer.
- **Correct** also requires all of the following:
  - the expected status (answer, question or no match);
  - the expected concepts;
  - no forbidden misreading;
  - the expected meaning in the top suggestion.

| | First run (held out) | After fixing what it found |
|---|---|---|
| Coverage | 100% | 100% |
| Correct | **95% (57/60)** | 100% (no longer held out) |
| Clarification cases correct | 5/5 | 5/5 |
| Rejection cases correct | 2/3 | 3/3 |
| Misreadings | 2 | 0 |

**Two older probe lists**, 77 everyday phrases and 79 harder phrases, were written while the engine was being built. They count only whether an answer came back (0 of 77 and 0 of 79 unanswered now). They are a coverage check, not a correctness score.

**Contract tests** check that every suggestion requires confirmation and that the server never marks a message confirmed. The 257 backend tests include these, and the 60 labelled cases.

## Latency by stage

Measured on an idle machine through the running app:

| Stage | p50 | Worst measured |
|---|---|---|
| Transcription, Tamil (12 recordings, warm model) | 1.88 s | 2.76 s |
| Transcription, English (2 recordings, includes the Tamil language check) | 3.45 s | 3.52 s |
| IntentBridge over HTTP via nginx (300 requests) | 10.6 ms | p95 30.9 ms |
| IntentBridge in process (60 requests) | 3.2 ms | p95 26.8 ms |
| Speech start, Tamil voice (one measurement) | 150 ms | — |
| Speech start, English voice (one measurement) | 298 ms | — |

## Language modes

Whisper's language detection was run on 14 phone recordings by one speaker:
- It labelled one English clip as Bengali (38%).
- It labelled two slow, fragmented Tamil clips as Telugu.
- The six clips that an earlier build had silently switched to Tamil were all really Tamil (four) or Tamil–English mixed (two).

So the app now behaves predictably in each mode:

| Mode | Behaviour |
|---|---|
| **Tamil** | Always transcribes as Tamil, with vasista22 |
| **English** | Always transcribes as English. If detection is at least 80% sure the speech is Tamil, the app offers "Transcribe it as Tamil instead" and changes nothing until the person presses it |
| **Auto** | Uses detection and shows the detected language and confidence |

In the browser test, a Tamil recording in English mode came out as the English translation "I want water." The app left those words unchanged and offered Tamil. Pressing the button gave எனக்குத் தண்ணி வேணும்.

## Voice experience checks

These were run in the browser with a simulated microphone. A MediaStream was fed with silence, a quiet tone or a recorded clip; a person did not speak into a real microphone.

| Check | Result |
|---|---|
| Microphone permission denied | Clear message, typing offered |
| Cancel while recording | Returns to start; microphone track stopped |
| Silence | "No words were recognised"; microphone track stopped |
| Tamil clip in English mode | Words left as heard; Tamil offered (95%) |
| Re-transcribe as Tamil | Correct Tamil text from vasista22 |
| Local voices available | Microsoft Valluvar (ta-IN); David, Mark, Zira (en-US). No en-IN voice installed |
| "Spoken aloud" status | Now shown only after the voice actually starts; a voice that never starts reports an error after 5 s |
| Whisper turned off | Microphone disabled with an explanation; typing, practice phrases and IntentBridge still work |

## Still outstanding

- Testing with people living with aphasia.
- A live microphone test with a person speaking.
- Noisy rooms and conversational speech from many speakers.
- Review of the Tamil wording by native speakers and speech-language therapists.
- Indian-accented English accuracy.
- An Indian English speech voice.

## Safeguards

- Nothing is spoken or sent until the person picks a suggestion and confirms it.
- Every suggestion says what it is based on.
- The engine asks a question when words allow different meanings.
- The chosen language is never changed silently.
- Audio and text stay on the device's own server; no outside AI service is used.
