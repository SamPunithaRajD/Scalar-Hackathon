<div align="center">

<img src="docs/readme/hero.svg" alt="FoundationSpeech: when words are hard to find, connection should never be lost" width="100%">

<br>

<img alt="Offline" src="https://img.shields.io/badge/runs-100%25%20offline-8659E8?style=for-the-badge&labelColor=1B1235">
<img alt="Languages" src="https://img.shields.io/badge/languages-தமிழ்%20%2B%20English-FF925C?style=for-the-badge&labelColor=1B1235">
<img alt="No cloud AI" src="https://img.shields.io/badge/cloud%20AI-none-BCA7FA?style=for-the-badge&labelColor=1B1235">
<img alt="Tests" src="https://img.shields.io/badge/backend%20tests-257-3FB950?style=for-the-badge&labelColor=1B1235">

<br><br>

<img alt="React" src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB">
<img alt="Vite" src="https://img.shields.io/badge/Vite_7-646CFF?style=flat-square&logo=vite&logoColor=white">
<img alt="Tailwind" src="https://img.shields.io/badge/Tailwind_3-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8">
<img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white">
<img alt="Python" src="https://img.shields.io/badge/Python_3.12-3776AB?style=flat-square&logo=python&logoColor=white">
<img alt="Whisper" src="https://img.shields.io/badge/faster--whisper-CTranslate2-111111?style=flat-square">
<img alt="Docker" src="https://img.shields.io/badge/Docker_Compose-2496ED?style=flat-square&logo=docker&logoColor=white">

<br><br>

**A voice-first communication companion for people living with aphasia, in Tamil and English.**
<br>
Speak in your own way. See exactly what was heard. Choose what you meant. Nothing is spoken until you confirm it.

<br>

[**Quick start**](#-quick-start) · [**How it works**](#-how-it-works) · [**IntentBridge**](#-intentbridge) · [**Evidence**](#-evidence) · [**Architecture**](#-architecture) · [**API**](#-api)

<sub>Built for the <b>Scaler × Wispr Flow · India Runs on Voice</b> hackathon. A communication aid: it does not diagnose, assess or treat aphasia.</sub>

</div>

<img src="docs/readme/divider.svg" width="100%" alt="">

## 💬 Why this exists

Aphasia changes how words are found, formed and understood, usually after a stroke. It does not take away intelligence. People often know exactly what they want to say, but the sentence arrives in fragments, at a pace everyday conversation does not wait for:

<table>
<tr>
<td width="50%" valign="top">

**What the person says**

> *“I… daughter… yesterday… sad.”*

Families and caregivers end up guessing.

</td>
<td width="50%" valign="top">

**What FoundationSpeech helps them share**

> *“I missed my daughter yesterday.”*

Chosen and confirmed by the person, then spoken aloud.

</td>
</tr>
</table>

An Indian Academy of Neurology expert group report estimates roughly two million people in India live with aphasia. That is an approximate figure, not a count of people this project can reach. We start in **Tamil Nadu**, which is why Tamil is a first-class language from day one.

| Who | Role |
|---|---|
| 🧑‍🦳 **Stroke survivors living with aphasia** | Primary users |
| 👨‍👩‍👧 **Family members and caregivers** | The other side of every conversation |
| 🏥 **Speech-language therapists, rehab centres, hospitals** | How it reaches people |

<img src="docs/readme/stats.svg" width="100%" alt="7.2% Tamil character error, 3.0% English word error, 57 of 60 IntentBridge cases correct on first run, zero cloud AI services">

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🧭 How it works

<img src="docs/readme/flow.svg" width="100%" alt="Speak, Understand, Ask, Confirm and speak">

1. **Speak.** Capture natural speech, even when it is incomplete. Pauses, restarts and single words are all welcome.
2. **Understand.** IntentBridge keeps the original words visible and offers up to three possible messages.
3. **Ask.** When the words could mean different things, it asks one simple question instead of guessing.
4. **Confirm & speak.** The person selects, edits or rejects a suggestion, confirms it, and only then is it spoken aloud.

> [!IMPORTANT]
> Suggestions never invent feelings or intentions. Every suggestion says what it is based on, and nothing is spoken or sent until the person confirms it.

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🌉 IntentBridge

<img src="docs/readme/intent.svg" width="100%" alt="IntentBridge turns fragments into possible meanings, asks one question, and speaks only the confirmed message">

IntentBridge is a **bilingual rule-based engine** written for this project. It runs offline in a few milliseconds. It is not a trained model, it is not aphasia-specific and it is not clinically validated.

<table>
<tr>
<td width="33%" valign="top">

### 🔎 Analysis
Tamil-aware tokens that never split a word at a vowel sign. Words are matched against a bilingual vocabulary of people, needs, actions, feelings, body parts and time. Unknown words are listed, not guessed.

</td>
<td width="33%" valign="top">

### ✍️ Composition
Sentence frames with separate English, written-Tamil and spoken-Tamil templates and Tamil sandhi. Each suggestion carries its basis: `your_words`, `your_answer`, `saved_phrase` or `possible_meaning`.

</td>
<td width="33%" valign="top">

### ❓ Clarification
One short question when the meaning is open, at most two per message. An answer becomes a fact for the next turn. “Something else” removes every guess.

</td>
</tr>
</table>

**Tamil grammar it understands.** Case suffixes (-ஐ, -க்கு, -இடம், -கிட்ட, -ல), past tense from verb endings following M. A. Nuhman's *Basic Tamil Grammar*, negatives (-வில்லை, -யல) and polite commands (-உங்க). Spoken markers like வேணும் and நேத்து switch answers to spoken Tamil, so the person's own register is kept.

**Romanised Tamil.** “vanakkam eppadi irukinga”, “enakku thanni venum” and “thalai valikudhu” are matched through a spelling key that folds th/t/d, ee/i, doubled letters and k/g. English words such as “valid” are not misread as வலி (pain).

<details>
<summary><b>Examples from the test suite</b></summary>
<br>

| Input | Suggestions | Question |
|---|---|---|
| I daughter yesterday sad | I felt sad about my daughter yesterday. · I felt sad yesterday. · I missed my daughter yesterday. *(possible)* | What about your daughter? |
| water please | Could you get me some water, please? · I'd like some water, please. | — |
| I want talk mother | I want to talk to my mother. · Please help me call my mother. *(possible)* | How would you like to talk to her? |
| நான் மகள் நேற்று வருத்தம் | நேற்று நான் என் மகளை நினைத்து வருத்தமாக இருந்தேன். · நேற்று நான் வருத்தமாக இருந்தேன். · நேற்று எனக்கு என் மகளைப் பார்க்க ஏக்கமாக இருந்தது. *(possible)* | உங்க மகளைப் பத்தி என்ன சொல்லணும்? |
| எனக்கு தண்ணி வேணும் | எனக்குத் தண்ணி வேணும். · தண்ணி கொஞ்சம் குடுங்க. | — |
| Vanakkam, eppadi irukinga? | வணக்கம்! எப்படி இருக்கீங்க? · Hello! How are you? | — |
| hi amma | வணக்கம் அம்மா! · Hello, Mum! | — |
| thalai valikudhu | எனக்குத் தலை வலிக்குது. · My head hurts. | — |
| moochu vida mudiyala | மூச்சு விட முடியல. உடனே உதவி பண்ணுங்க. · I can't breathe properly. Please get help now. | — |

</details>

<details>
<summary><b>Limits</b></summary>
<br>

The vocabulary covers about 160 everyday concepts and phrases, not open conversation: family and carers, including மாமா, அத்தை, சித்தி and other relatives; needs such as water, food, medicine, toilet, pillow, fan, light, TV and a phone charger; feelings; pain and ten body parts; time; questions about the time, the day, meals, medicine, appointments and going home; "where is my …"; requests for the window, door, music, AC, TV channel and volume; Indian English such as "I am having fever", "my head is paining", "close the fan", "time pass" and "nature call"; colloquial Tamil and Tanglish such as காய்ச்சலா இருக்கு, பசிக்கல, சாப்டீங்களா, இட்லி, சுடு தண்ணி, "enga poreenga" and "enna panradhu"; symptoms such as fever, cold and cough, BP, sugar and loose motions; and social phrases. Speech outside it gets a gentle question or is offered back as written, never a guess. The Tamil templates still need review by native speakers and speech-language therapists.

</details>

<img src="docs/readme/divider.svg" width="100%" alt="">

## 📱 Inside the app

<table>
<tr>
<td width="50%" valign="top">

#### 🎙️ Voice Studio
A crystal-ball microphone that ripples with the real audio signal. Local Whisper transcription in Tamil or English; edit the words before going further.

#### 🌉 IntentBridge
Heard → Clarify → Meanings → Confirm → Spoken. Select, edit, reject, answer a question, or write the message yourself.

#### 🙂 Feelings
Ten feelings, a strength, and optional words such as “about my family”.

#### 🧸 Nico
A friendly mascot with moods. It greets you with “Hi” or “வணக்கம்” and celebrates when a message is found.

</td>
<td width="50%" valign="top">

#### 🖼️ Pictures
Core words plus Family, Food, Activities, Places, Feelings and Everyday Needs, joined into a sentence.

#### 🗣️ Conversations
A practice partner or a real in-person conversation, with speech for every message.

#### ⭐ My Expressions
Personal phrases in six groups, with add, edit, delete with undo, and speak.

#### ⚙️ Settings
தமிழ் / English, dark and light theme, larger text and calm motion. Everything is stored in the browser.

</td>
</tr>
</table>

The landing page at `/` tells the story with a pinned scroll journey, an interactive IntentBridge demo and a scroll progress bar. The app lives at `/app`.

<img src="docs/readme/divider.svg" width="100%" alt="">

## 📊 Evidence

Every figure was measured on one laptop (Intel Core i7-1260P, CPU only, int8). Full methods are in [docs/EVIDENCE.md](docs/EVIDENCE.md).

> [!NOTE]
> These are general-speaker benchmarks on read speech. None of them is an aphasia-specific or clinical validation.

| Language | Data | Model | Clips · speakers | CER | WER |
|---|---|---|---|---|---|
| Tamil | Common Voice 27.0 test | Whisper small | 600 · 381 | 20.2% | 70.2% |
| Tamil | Common Voice 27.0 test | **vasista22/whisper-tamil-small** | 600 · 381 | **7.2%** | **35.6%** |
| English | LibriSpeech test-clean | Whisper base | 1,000 · 40 | 1.6% | 4.5% |
| English | LibriSpeech test-clean | **Whisper small** | 1,000 · 40 | **1.0%** | **3.0%** |

| IntentBridge, 60 held-out labelled cases | First run |
|---|---|
| Correct (status, concepts, top meaning, no misreading) | **57 / 60** |
| Clarification cases | 5 / 5 |
| Coverage | 100% |

| Stage | p50 |
|---|---|
| Tamil transcription, warm model | 1.88 s |
| IntentBridge over HTTP | 10.6 ms |
| Speech start, Tamil voice | 150 ms |

<details>
<summary><b>Tamil in depth: real recordings, FLEURS and what we learned</b></summary>
<br>

**Dedicated Tamil model.** Tamil speech uses [`vasista22/whisper-tamil-small`](https://huggingface.co/vasista22/whisper-tamil-small), converted to CTranslate2 int8 (253 MB) and run locally. On twelve phone recordings it kept spoken forms that `small` rewrote: பாக்கணும், போன்ல சார்ஜ் இல்ல, இங்க. A small LoRA fine-tuning experiment did not improve it on dev, so the model is used as published. See [ml/README.md](ml/README.md).

**Real recordings** (one speaker, 14 phone clips, CER with stock models):

| Clip group | `small` | `base` |
|---|---|---|
| Formal Tamil (3) | 0.05 | 0.12 |
| Everyday / Chennai Tamil (4) | 0.16 | 0.30 |
| Fragmented Tamil (3) | 0.10 | 0.37 |
| Tamil + English mixed (2) | 0.88 | 0.91 |
| English (2) | 0.00 | 0.12 |

- `base` made meaning-changing errors: வலி (pain) became வாளி (bucket).
- Tamil–English mixing is the weakest area, so the app always shows the words for checking first.
- Automatic language detection failed on fragmented clips, exactly the speech pattern of aphasia. Forcing the chosen language fixed it, which is why the app always sends the selected language.

**FLEURS Tamil dev** (50 clips, `small`): mean CER 0.23, median 0.19.

**Language modes.** Tamil mode always transcribes as Tamil. English mode always transcribes as English; if detection is at least 80% sure the speech is Tamil, the app offers “Transcribe it as Tamil instead” and changes nothing until the person presses it. Auto mode shows the detected language and confidence.

**Text-to-speech.** Only voices installed on the device are used. The app picks a voice by the message's script and never reads Tamil with an English voice.

</details>

<details>
<summary><b>Still outstanding</b></summary>
<br>

- Testing with people living with aphasia (we propose a pilot with 30–50 people and their communication partners).
- A live microphone test with a person speaking.
- Noisy rooms and conversational speech from many speakers.
- Review of the Tamil wording by native speakers and speech-language therapists.
- Indian-accented English accuracy, and an Indian English speech voice.

</details>

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🏗️ Architecture

```mermaid
flowchart TD
    U([🧑 Person]) -->|speaks| B[Browser<br/>React · Web Audio]
    B -->|:8080| N[nginx<br/>frontend container]
    N -->|/| S[Built React app]
    N -->|/api| F[FastAPI<br/>backend container]
    F --> T[/api/transcribe<br/>PyAV → faster-whisper/]
    F --> I[/api/intent/suggest<br/>analysis → composer/]
    T -.local weights.-> W[(Whisper small<br/>vasista22 Tamil)]
    I --> Q{Clear?}
    Q -->|no| A[One question]
    Q -->|yes| G[Up to 3 suggestions]
    G --> C([✅ Person confirms])
    C -->|device voice| V[🔊 Spoken aloud]

    classDef warm fill:#FF925C,stroke:#FF925C,color:#0E0A1C
    classDef purple fill:#241B45,stroke:#8659E8,color:#F4F1FF
    class C,V warm
    class B,N,S,F,T,I,W,Q,A,G purple
```

| Stage | Where | What it is |
|---|---|---|
| Capture | Browser (Web Audio, MediaRecorder) | Records audio; the waveform is drawn from the real signal |
| Transcription | FastAPI, faster-whisper | Whisper `small` for English, `vasista22/whisper-tamil-small` for Tamil, running locally |
| Interpretation | FastAPI, `app/services/intent` | Bilingual rule-based language processing written for this project |
| Confirmation | The app | The backend never marks anything as confirmed |
| Speech output | Browser, device voices only | Text-to-speech installed on the device |

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🚀 Quick start

> [!TIP]
> All you need is Docker. No API keys, no cloud account.

**1. Get the code**

```bash
git clone https://github.com/SamPunithaRajD/Scalar-Hackathon.git
cd Scalar-Hackathon
```

**2. Build the Tamil speech model** (once, about 10 minutes, needs internet)

```bash
docker compose run --rm tamil-model
```

This downloads [`vasista22/whisper-tamil-small`](https://huggingface.co/vasista22/whisper-tamil-small) and converts it into `models/tamil` (about 240 MB). Skip it and the app still runs, but Tamil uses the standard Whisper model, with about three times more character errors (20.2% against 7.2%).

**3. Start the app**

```bash
docker compose up --build
```

| Open | URL |
|---|---|
| 🌐 App and landing page | <http://localhost:8080> |
| 📘 API documentation | <http://localhost:8000/api/docs> |

The first transcription downloads Whisper `small` once (about 486 MB) into the `whisper-models` volume. After that, speech works with no network at all. IntentBridge needs no download. Stop with `docker compose down`, and add `-v` to delete the downloaded model too.

> [!NOTE]
> Use Chrome or Edge on `localhost`, and allow the microphone. Speech output uses the voices installed on the computer: on Windows, add the Tamil voice under *Settings → Time & language → Speech* for Tamil to be spoken aloud.

<details>
<summary><b>Local development without Docker</b></summary>
<br>

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --port 8000
```

In another terminal at the repository root:

```bash
npm install
npm run dev
```

The dev server runs at <http://localhost:5173> and proxies `/api` to port 8000. On macOS or Linux, activate with `source .venv/bin/activate`. Run the backend tests with `pytest` inside `backend/`.

</details>

<details>
<summary><b>Tamil model setup</b></summary>
<br>

With Docker, `docker compose run --rm tamil-model` does everything. Without Docker, install `torch`, `transformers` and `ctranslate2`, then run:

```bash
python ml/export.py --model vasista22/whisper-tamil-small --out models/tamil
```

Restart the backend. The weights stay out of git. Without the folder, Tamil uses the default model. To keep the model somewhere else, set `FSA_TAMIL_MODEL_DIR` in `.env`.

</details>

<details>
<summary><b>Configuration</b></summary>
<br>

Copy `.env.example` to `.env` to change defaults. Every value is optional.

| Variable | Default | Purpose |
|---|---|---|
| `FSA_WEB_PORT` | `8080` | Port for the app |
| `FSA_API_PORT` | `8000` | Port for the API |
| `FSA_WHISPER_ENABLED` | `true` | Turn server transcription on or off |
| `FSA_WHISPER_MODEL` | `small` | `small` keeps colloquial Tamil far better; `base` is about three times faster |
| `FSA_WHISPER_ALLOW_DOWNLOAD` | `true` | Download weights once on first use |
| `FSA_WHISPER_PRELOAD` | `false` | Load the model in the background at startup |
| `FSA_TAMIL_MODEL_DIR` | `./models/tamil` | CTranslate2 folder of a Tamil Whisper model |
| `FSA_TAMIL_MODEL_NAME` | *(empty)* | Name reported for that model |
| `VITE_BACKEND_URL` | *(empty)* | Only when the API is hosted on a different origin |

</details>

<details>
<summary><b>Troubleshooting</b></summary>
<br>

| Symptom | What to do |
|---|---|
| Sidebar says “Service offline” | Check `docker compose ps`. Feelings, Pictures, saved phrases and typing still work |
| The first transcription is slow | It is downloading the Whisper model. Later requests take a few seconds on CPU |
| “Whisper unavailable” | See the reason in `/api/config`; meanwhile type, or use Feelings and Pictures |
| Microphone does not start | Allow microphone access. Browsers only allow it on `localhost` or HTTPS |
| Port 8080 or 8000 is in use | Set `FSA_WEB_PORT` / `FSA_API_PORT` in `.env` |

</details>

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🔌 API

All errors use `{"error": {"code": "...", "message": "..."}}`.

| Method | Path | Returns |
|---|---|---|
| `GET` | `/api/health` | `{status, service, version}` |
| `GET` | `/api/config` | Transcription status, languages, engine, limits |
| `POST` | `/api/transcribe` | Multipart `file` and optional `language` (`auto` / `en` / `ta`) → text, language, segments |
| `POST` | `/api/intent/suggest` | `{transcript, language, context?, answers?}` → suggestions and at most one question |

<details>
<summary><b>Example IntentBridge request and response</b></summary>
<br>

```json
{ "transcript": "நான் மகள் நேற்று வருத்தம்", "language": "ta-IN",
  "answers": [{ "question_id": "relation:daughter", "option_id": "talk" }] }
```

```json
{
  "mode": "rule_based",
  "engine": "foundationspeech-local",
  "language": "ta-IN",
  "status": "needs_confirmation",
  "analysis": { "people": ["daughter"], "feelings": ["sad"], "times": ["yesterday"], "unrecognised": [] },
  "suggestions": [
    { "text": "நேற்று நான் என் மகளிடம் பேச விரும்பினேன். நான் வருத்தமாக இருந்தேன்.", "basis": "your_answer", "requires_user_confirmation": true },
    { "text": "நேற்று நான் என் மகளிடம் பேச விரும்பினேன்.", "basis": "your_answer", "requires_user_confirmation": true },
    { "text": "நேற்று நான் என் மகளை நினைத்து வருத்தமாக இருந்தேன்.", "basis": "your_words", "requires_user_confirmation": true }
  ],
  "clarification": null,
  "confirmed": false,
  "requires_confirmation": true
}
```

`status` is `needs_confirmation`, `needs_clarification` or `no_match`. Audio errors include `EMPTY_AUDIO`, `AUDIO_TOO_SHORT`, `AUDIO_TOO_LONG`, `UNSUPPORTED_AUDIO`, `NO_SPEECH` and `TRANSCRIPTION_UNAVAILABLE`. Accepted formats are WEBM, OGG, WAV, MP3, M4A, FLAC and AAC, up to 25 MB and 120 seconds.

</details>

<img src="docs/readme/divider.svg" width="100%" alt="">

## 🛡️ Safeguards

| | |
|---|---|
| ✅ | Nothing is spoken or sent until the person picks a suggestion and confirms it |
| 🏷️ | Every suggestion says what it is based on |
| ❓ | The engine asks a question when words allow different meanings |
| 🌐 | The chosen language is never changed silently |
| 🔒 | Audio and text stay on your own server; no outside AI service is used |

## 🗂️ Repository layout

```
├── backend/              FastAPI service: api, schemas, audio, transcription, intent engine
│   ├── evaluation/       IntentBridge scoring
│   └── tests/            pytest suite
├── src/
│   ├── landing/          landing page sections
│   ├── app/              communication app: screens, hooks, state, Nico
│   ├── components/       shared UI, CrystalizedBall, mascot
│   └── lib/              API client, speech, storage
├── ml/                   Tamil ASR: datasets, benchmarks, LoRA experiment, export
├── docs/                 evidence and README artwork
├── deploy/nginx.conf     static hosting and /api proxy
└── docker-compose.yml
```

## 🔬 Research background

This prototype grows out of the FoundationSpeech-Aphasia research project, which explores speech foundation models (Wav2Vec 2.0, HuBERT, WavLM and the Whisper encoder) for aphasia research. Those models live in a separate research backend and are **not** part of this app. This app uses Whisper only for speech recognition.

<br>

<div align="center">

<img src="docs/readme/divider.svg" width="60%" alt="">

<br>

**When words are hard to find, connection should never be lost.**

<sub>Made in Tamil Nadu for the Scaler × Wispr Flow hackathon</sub>

</div>
