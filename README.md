# FoundationSpeech-Aphasia

> When words are hard to find, connection should never be lost.

FoundationSpeech is a voice-first communication companion for people living with aphasia, in **Tamil and English (India)**. A person speaks in their own way, sees exactly what was recognised, chooses from a few possible meanings (or writes their own), and shares a message only after they confirm it.

Everything runs on your own machine or server: speech recognition (Whisper), the IntentBridge meaning engine and text-to-speech. **No third-party AI service and no API key is used.**

Built for the **Scaler × Wispr Flow — India Runs on Voice** hackathon (Round 2: working prototype).

It is a communication aid. It does not diagnose, assess or treat aphasia.

---

## The problem

Aphasia affects how words are found, formed and understood, usually after a stroke. It does not take away intelligence. People often know exactly what they want to say, but the sentence arrives in fragments ("I… daughter… yesterday… sad."), at a pace everyday conversation does not wait for. Families and caregivers end up guessing.

## Who it is for

- **Primary users:** stroke survivors living with aphasia.
- **Secondary users:** family members and caregivers, the people on the other side of the conversation.
- **Distribution:** speech-language therapists, rehabilitation centres and hospitals.
- **Initial geography:** Tamil Nadu, which is why Tamil is a first-class language from day one.

For national context, an Indian Academy of Neurology expert group report estimates roughly two million people in India live with aphasia. That is an approximate figure, not an exact count, and it is not the number of people this project can reach. We propose a pilot with 30–50 people with aphasia and their communication partners before claiming any outcome.

## The solution

FoundationSpeech keeps the person in control at every step:

1. **Speak** — capture natural speech, even when it is incomplete.
2. **Understand** — IntentBridge offers up to three possible messages and, when meaning is unclear, asks one simple question. The original words always stay visible.
3. **Connect** — the person selects, edits or rejects a suggestion, confirms it explicitly, and only then is it spoken aloud.

Suggestions never invent feelings or intentions, and nothing is spoken or sent until the person confirms it.

## What is in the app

**Landing page (`/`)** — the product story: mission, the Speak → Understand → Connect journey, an interactive IntentBridge demonstration, capabilities, the technology pipeline with honest implementation status, and accessibility and impact. Dark by default, with a light theme.

**Communication app (`/app`)**

| Screen | What it does |
|---|---|
| Home | Start speaking, quick paths to every tool, recent messages and saved phrases |
| Voice Studio | Microphone capture with a live waveform drawn from the real audio signal; local Whisper transcription with Tamil or English chosen; edit the words before going further |
| IntentBridge | Heard → Clarify → Meanings → Confirm → Spoken. Shows which words were recognised; select, edit, reject, answer up to two short questions, use your own words, or write the message yourself |
| Feelings | Ten feelings, a strength, and optional words ("about my family") |
| Pictures | Core words plus Family, Food, Activities, Places, Feelings and Everyday Needs, joined into a sentence |
| Conversations | Practice partner or an in-person conversation; text-to-speech for every message; the partner can speak (local Whisper) or type their reply |
| My Expressions | Personal phrases in six groups, with add, edit, delete (with undo) and speak |

Settings: **Tamil / English** (தமிழ் / English), dark/light theme, larger text, calm motion. Preferences, saved phrases and recent messages are stored in the browser (`localStorage`).

## Tamil and English

The MVP supports exactly two languages: Tamil (`ta-IN`) and Indian English (`en-IN`). The language switch is in the sidebar (Settings on mobile) and is remembered.

| Capability | Tamil status | How it works |
|---|---|---|
| Language selection | Implemented, tested in the browser | Switch any time; defaults to Tamil when the browser language is Tamil |
| Interface labels and navigation | Implemented, tested in the browser | Every app screen, status, error and help text. Strings were written for this project and still need review by a native Tamil speaker and an SLT |
| Tamil script rendering | Implemented, tested | Noto Sans Tamil, `lang="ta"` on the page; layouts checked at 375 px and desktop widths |
| Transcription (Whisper, local) | Implemented, tested with one speaker’s phone recordings, 50 FLEURS clips and synthetic audio | The selected language is sent to Whisper. See the results below. Not yet tested with a live microphone in this build |
| Transcript display | Implemented, tested | Tamil script preserved exactly as recognised, never translated |
| IntentBridge suggestions | Implemented, tested (rule-based engine, see below) | Tamil sentences are written in Tamil, in the person’s register (spoken தண்ணி வேணும் stays spoken). Tamil inflections such as மகள், மகளை, மகளிடம், மகள்கிட்ட are recognised |
| Clarification question and options | Implemented, tested | In Tamil for Tamil input |
| Confirmed message | Implemented, tested | The Tamil text is what gets confirmed, saved and spoken |
| Speech output (TTS) | Implemented, tested on one Windows device | The app picks a voice by the message's script and never reads Tamil with an English voice. If no Tamil voice exists, it says so and keeps the text on screen |
| Feelings and Pictures | Implemented, tested | Tamil sentences are composed with Tamil grammar (சோகமாகவும் தனிமையாகவும் உணர்கிறேன்; எனக்கு + தண்ணீர் + வேண்டும்) |
| Expressions and Conversations | Implemented | Tamil starter phrases, quick replies and practice replies |
| Code-switching (Tamil + English) | Experimental | The engine reads English words inside Tamil speech (doctor, appointment, phone) and answers in Tamil, with a visible "experimental" notice. Whisper itself handles mixed speech poorly (CER ~0.9) |

**Dedicated Tamil model.** When a Tamil model folder is configured, Tamil speech uses [`vasista22/whisper-tamil-small`](https://huggingface.co/vasista22/whisper-tamil-small), a Whisper small fine-tuned on Tamil by its authors, converted to CTranslate2 int8 (253 MB) and run locally. English keeps the default Whisper model. With automatic detection, clips detected as Tamil are transcribed again with the Tamil model. Benchmarked on 600 clips from 381 speakers of the official Common Voice Tamil 27.0 test split (at most 5 clips per speaker, same decoding settings):

| Model | CER | WER | Per-speaker mean CER | Real-time factor (CPU) |
|---|---|---|---|---|
| Whisper `small` | 0.202 | 0.702 | 0.219 | 1.08 |
| `vasista22/whisper-tamil-small` | **0.072** | **0.356** | **0.077** | 0.99 |

On the twelve Tamil recordings below it kept spoken forms that `small` rewrote: பாக்கணும், போன்ல சார்ஜ் இல்ல, இங்க. A small LoRA fine-tuning experiment on Common Voice did not improve it on the dev set, so the model is used as published. Data preparation, the benchmark, the training pipeline and reproducible commands are in [ml/README.md](ml/README.md). Common Voice is read speech, and none of this was tested on aphasic speech.

The tables that follow were measured earlier with the stock models only.

**Whisper Tamil results: real recordings.** Fourteen phone recordings of a human speaker (`.m4a`, 3–12 s each), read from [a recording sheet](recordings/sentences.txt): three formal Tamil sentences, four everyday or Chennai-style sentences, two Tamil–English mixes, three fragmented sentences with long pauses (aphasia-style), and two English lines. The recordings themselves are kept out of git. Character error rate (CER) with the language set by the app, CPU `int8`:

| Clip group | `small` (default) | `base` |
|---|---|---|
| Formal Tamil (3) | 0.05 | 0.12 |
| Everyday / Chennai Tamil (4) | 0.16 | 0.30 |
| Fragmented Tamil (3) | 0.10 | 0.37 |
| Tamil + English mixed (2) | 0.88 | 0.91 |
| English (2) | 0.00 | 0.12 |
| Time per clip | ~3–6 s | ~1 s |
| Automatic detection gave Tamil script | 10 of 12 Tamil clips | 7 of 12 |

What the recordings showed:

- **`small` is clearly better on real speech** (CER 0.11 on Tamil clips without English, against 0.27 for `base`). `base` made meaning-changing errors: வலி (pain) became வாளி (bucket), and "daughter" became "Doctor".
- **Colloquial endings are normalised by both models:** வேணும் was written as வேண்டும் every time. பாக்கணும், மெதுவா, தண்ணி and நேத்து survived with `small`; இங்க became இங்கே.
- **Tamil–English mixing is the weakest area.** English words were rewritten in Tamil script (டாட்டார் அப்பன்மெண்டு), and in one clip Whisper replaced "phone" with the Tamil word கைபேசி and இல்ல with இல்லை. Whisper changed what was said, so the app always shows the words for checking and correction before anything else happens.
- **Automatic detection failed on the fragmented clips, which is exactly the speech pattern of aphasia.** With `small` it returned Devanagari and Telugu script; with `base`, Japanese. Forcing the chosen language fixed both. This confirms the app's default of sending the selected language.
- **IntentBridge:** Whisper heard மகளிடம் as மகலிடம்; the engine's Tamil stems still recognise it as மகள் (daughter).

**Whisper Tamil results: FLEURS.** 50 clips from the Google FLEURS Tamil dev set (32 female and 18 male clips; formal read sentences, 11 s on average), `small`, language set to Tamil: 48 transcribed, 2 returned "no words recognised". Mean CER 0.23, median 0.19; 7 clips under 0.10. Automatic detection chose Tamil for 44 of 50 clips. About 16 s per clip on this CPU while other work was running.

An earlier run on seven clips synthesised with the Windows "Microsoft Valluvar" ta-IN voice gave similar conclusions (mean CER 0.17 for `small`, 0.23 for `base`).

**Still untested:** speakers living with aphasia, conversational speech from many speakers and ages, noisy hospital or home settings, and a live microphone in this build.

**Text-to-speech.** Only voices installed on the device (`localService`) are used; cloud voices that some browsers list are skipped. On the test machine that meant Microsoft Valluvar (ta-IN) for Tamil and Microsoft David (en-US) for English; no en-IN voice was installed. Playback was confirmed by the utterance's start and end events, not by a listening test. The no-voice fallback was tested by hiding the Tamil voice.

## Architecture

```
Browser ──► nginx (frontend container, :8080)
              ├── /        → built React app (Vite)
              └── /api/*   → FastAPI (backend container, :8000)
                               ├── /api/transcribe       → PyAV decode → faster-whisper (local weights)
                               └── /api/intent/suggest   → analysis → rule-based composer → suggestions + one question
```

| Stage | Where | What it is |
|---|---|---|
| Capture | Browser (Web Audio, MediaRecorder) | Records audio; the waveform is drawn from the real signal |
| Transcription | FastAPI, faster-whisper `small`; `vasista22/whisper-tamil-small` for Tamil when configured | Trained speech-recognition models (Whisper), running locally |
| Interpretation | FastAPI, `app/services/intent` | Bilingual rule-based language processing written for this project. Not a trained model, not aphasia-specific, not clinically validated |
| Clarification and confirmation | API proposes at most one question at a time; the person confirms in the app | The backend never marks anything as confirmed |
| Speech output | Browser, device voices only | Text-to-speech installed on the device |

## IntentBridge engine

The engine lives in `backend/app/services/intent/` and runs without a network connection.

1. **Analysis** (`analysis.py`). Tamil-aware tokens: a Tamil word is never split at a vowel sign. Every token is matched against a bilingual vocabulary (`lexicon.py`) of people, needs, actions, feelings, body parts and time words. Tamil uses exact words plus a few safe prefix stems, at least 3 code points long, so மகளிடம் matches மகள் but கை cannot swallow கண்ணாடி. Words it does not know are listed as unrecognised, not guessed. The output language follows the script the person actually used, so Tamil is never answered in English. Spoken Tamil markers (வேணும், -கிட்ட, நேத்து …) switch the answers to spoken Tamil.
   - **Everyday phrases.** Multi-word phrases are matched before single words: greetings, "how are you", "I'm fine", thanks, sorry, goodbye, wait, "say that again", "speak slowly", "I don't understand", "I don't know", yes, okay and "my name is …", plus urgent phrases ("I can't breathe", "emergency").
   - **Romanised Tamil.** Tamil typed or transcribed in Latin letters ("vanakkam eppadi irukinga", "enakku thanni venum", "thalai valikudhu") is matched through a spelling key in `romanised.py`. The key folds the usual variations: th/t/d, ee/i, doubled letters, k/g. Weak, spelling-based matches are only trusted when most of the sentence is romanised Tamil, so an English word such as "valid" is not read as வலி (pain). Romanised input is answered in spoken Tamil script, with one English version alongside.
   - **Grammar.** Case suffixes (-ஐ, -க்கு, -இடம், -கிட்ட, -ல, -இலிருந்து …) are stripped before lookup. Past tense is read from the verb ending (-த்த்-, -ந்த்-, -ட்-, -இன்- with -ஏன், -ஆன், -அது …), following M. A. Nuhman's *Basic Tamil Grammar*. Negative verb forms (-வில்லை, -யல, -ஆது) and polite commands (-உங்க) are recognised.
2. **Composition** (`compose.py`). Sentence frames for needs, contact with a person, feelings, pain and simple replies, with separate English, written-Tamil and spoken-Tamil templates and Tamil sandhi (எனக்குத் தண்ணீர், மகளைப் பார்க்க). Each suggestion carries its basis: `your_words`, `your_answer`, `saved_phrase` or `possible_meaning` for a link the person did not say.
3. **Clarification.** When the words allow clearly different meanings, the engine asks one short question, such as "What about your daughter?" or "Where does it hurt?". It asks at most two per message. An answer becomes a fact for the next turn. "Something else" removes every possible-meaning suggestion. A sentence of three or more words with nothing recognised is offered back as written, so the person can still confirm and speak it. Shorter unrecognised input gets pictures, typing or speaking again.

Examples from the test suite (`backend/tests/test_intent.py`):

| Input | Suggestions | Question |
|---|---|---|
| I daughter yesterday sad | I felt sad about my daughter yesterday. · I felt sad yesterday. · I missed my daughter yesterday. *(possible)* | What about your daughter? |
| water please | Could you get me some water, please? · I'd like some water, please. | — |
| I want talk mother | I want to talk to my mother. · Please help me call my mother. *(possible)* | How would you like to talk to her? |
| நான் மகள் நேற்று வருத்தம் | நேற்று நான் என் மகளை நினைத்து வருத்தமாக இருந்தேன். · நேற்று நான் வருத்தமாக இருந்தேன். · நேற்று எனக்கு என் மகளைப் பார்க்க ஏக்கமாக இருந்தது. *(possible)* | உங்க மகளைப் பத்தி என்ன சொல்லணும்? |
| எனக்கு தண்ணி வேணும் | எனக்குத் தண்ணி வேணும். · தண்ணி கொஞ்சம் குடுங்க. | — |
| நான் இன்று தனிமையாக உணர்கிறேன் | இன்று நான் தனிமையாக உணர்கிறேன். · கொஞ்ச நேரம் என்னுடன் இருங்கள். *(possible)* | — |
| Vanakkam, eppadi irukinga? | வணக்கம்! எப்படி இருக்கீங்க? · Hello! How are you? | — |
| hi amma | வணக்கம் அம்மா! · Hello, Mum! | — |
| thalai valikudhu | எனக்குத் தலை வலிக்குது. · My head hurts. | — |
| good morning, I have a headache | Good morning! My head hurts. · Please help me, my head hurts. | — |
| moochu vida mudiyala | மூச்சு விட முடியல. உடனே உதவி பண்ணுங்க. · I can't breathe properly. Please get help now. | — |

**Limits.** The vocabulary covers about 110 everyday concepts and phrases, not open conversation:

- family and carers;
- needs such as water, food, medicine, toilet, bath, fan, light, TV and a phone charger;
- feelings, including cold, hot and dizzy;
- pain and ten body parts;
- time;
- social phrases.

Speech outside it gets a gentle question or is offered back as written, never a guess. Romanised Tamil depends on how Whisper spells it; badly garbled romanisation is not recoverable. The Tamil templates were written for this project and need review by native speakers and speech-language therapists.

## Technology

- **Frontend:** React 19, Vite 7, Tailwind CSS 3, Motion for React
- **Backend:** Python 3.12, FastAPI, Pydantic, PyAV, faster-whisper (CTranslate2)
- **Delivery:** Docker Compose, nginx

## Run it

### Requirements

- Docker with Docker Compose v2
- About 2 GB of free disk space for the images (plus ~470 MB for the Whisper `small` model, downloaded on first use)
- No API keys are required

### Start

```bash
git clone <this repository>
cd <repository folder>
docker compose up --build
```

Then open:

- App and landing page: <http://localhost:8080>
- API documentation: <http://localhost:8000/api/docs>

The landing page and every communication screen work as soon as the containers start. The first transcription downloads the Whisper model once; it is kept in the `whisper-models` volume and later loads with no network access. IntentBridge needs no download at all.

**Offline operation** was tested by running the backend image with networking disabled (`docker run --network none`) and the cached weights: Tamil and English recordings were transcribed and interpreted. The page fonts come from Google Fonts; offline, the browser falls back to system fonts (Tamil still renders with the system Tamil font).

Stop with `docker compose down` (add `-v` to also delete the downloaded model).

### Local development (without Docker)

```bash
# backend
cd backend
python -m venv .venv
.venv/Scripts/activate        # Windows  (source .venv/bin/activate on macOS/Linux)
pip install -r requirements-dev.txt
uvicorn app.main:app --port 8000

# frontend, in another terminal at the repository root
npm install
npm run dev                   # http://localhost:5173, proxies /api to port 8000
```

Run the backend tests with `pytest` inside `backend/`.

## Configuration

Copy `.env.example` to `.env` to change defaults. Every value is optional.

| Variable | Default | Purpose |
|---|---|---|
| `FSA_WEB_PORT` | `8080` | Port for the app |
| `FSA_API_PORT` | `8000` | Port for the API |
| `FSA_WHISPER_ENABLED` | `true` | Turn server transcription on or off |
| `FSA_WHISPER_MODEL` | `small` | `small` keeps colloquial Tamil far better; `base` is about three times faster |
| `FSA_WHISPER_ALLOW_DOWNLOAD` | `true` | Download weights once on first use. With `false`, transcription reports unavailable until weights are present |
| `FSA_WHISPER_PRELOAD` | `false` | Load the model in the background at startup |
| `FSA_TAMIL_MODEL_DIR` | `./models/tamil` | CTranslate2 folder of a Tamil Whisper model (see [ml/README.md](ml/README.md)). If it is missing, Tamil uses the default model |
| `FSA_TAMIL_MODEL_NAME` | *(empty)* | Name reported for that model, e.g. `vasista22/whisper-tamil-small` |
| `VITE_BACKEND_URL` | *(empty)* | Only when the API is hosted on a different origin |

## Whisper integration

- Engine: `faster-whisper` (the Whisper models running on CTranslate2), default model `small`, CPU `int8`.
- Tamil model (optional): build it once with `python ml/export.py --model vasista22/whisper-tamil-small --out models/tamil` and restart. The weights stay out of git. Without the folder the app runs exactly as before.
- The model loads lazily on the first transcription; the API starts without it. `/api/config` reports the state: `ready`, `cached`, `download_on_first_use`, `disabled`, `not_installed`, `not_downloaded` or `failed`.
- Language: Tamil (`ta`) or English (`en`), taken from the person's choice; automatic detection is available but unreliable for short Tamil phrases. When English is chosen but Whisper is at least 80% sure the speech is Tamil, the clip is transcribed as Tamil, so speaking Tamil with the English setting still gives Tamil script.
- Accepted formats: WEBM, OGG, WAV, MP3, M4A/MP4, FLAC, AAC, up to 25 MB and 120 seconds.
- Empty, too-short, silent, unreadable and oversized recordings are rejected with a clear message. Voice activity detection and Whisper's own no-speech probability filter out segments without speech.

**Limitations.** Whisper recognises words; it does not understand what a person means. It often smooths over hesitations and repetitions, and it was not trained on aphasic speech, so accuracy for fragmented speech is unverified. Tamil was evaluated with one speaker’s recordings, 50 FLEURS clips and synthetic audio (see Tamil and English above). On CPU, larger models are slow.

## API

All errors use `{"error": {"code": "...", "message": "..."}}`.

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/health` | — | `{status, service, version}` |
| GET | `/api/config` | — | Transcription status and languages, intent engine, limits, practice phrases |
| POST | `/api/transcribe` | multipart `file`, optional `language` (`auto`/`en`/`ta`) | `{text, language, language_probability, duration_seconds, engine, model, segments, …}` |
| POST | `/api/intent/suggest` | `{transcript, language?: "ta-IN" \| "en-IN", context?: {saved_expressions}, answers?: [{question_id, option_id}]}` | See below |

Example request and response (trimmed `analysis`):

```json
{ "transcript": "நான் மகள் நேற்று வருத்தம்", "language": "ta-IN",
  "answers": [{ "question_id": "relation:daughter", "option_id": "talk" }] }
```

```json
{
  "mode": "rule_based",
  "engine": "foundationspeech-local",
  "language": "ta-IN",
  "original_transcript": "நான் மகள் நேற்று வருத்தம்",
  "normalised_transcript": "நான் மகள் நேற்று வருத்தம்",
  "status": "needs_confirmation",
  "analysis": { "people": ["daughter"], "feelings": ["sad"], "times": ["yesterday"], "unrecognised": [], "language_mix": "ta", "register": "written" },
  "suggestions": [
    { "id": "s1-fcae990fde69", "text": "நேற்று நான் என் மகளிடம் பேச விரும்பினேன். நான் வருத்தமாக இருந்தேன்.", "basis": "your_answer", "requires_user_confirmation": true },
    { "id": "s2-1676b67c8bc5", "text": "நேற்று நான் என் மகளிடம் பேச விரும்பினேன்.", "basis": "your_answer", "requires_user_confirmation": true },
    { "id": "s3-526aff2b119f", "text": "நேற்று நான் என் மகளை நினைத்து வருத்தமாக இருந்தேன்.", "basis": "your_words", "requires_user_confirmation": true }
  ],
  "clarification": null,
  "note_key": "rule_based",
  "confirmed": false,
  "requires_confirmation": true
}
```

`status` is `needs_confirmation`, `needs_clarification` (a question but no suggestion yet) or `no_match` (nothing recognised; the question offers pictures, typing or speaking again).

Common error codes: `EMPTY_AUDIO`, `AUDIO_TOO_SHORT`, `AUDIO_TOO_LONG`, `AUDIO_TOO_LARGE`, `UNSUPPORTED_AUDIO`, `UNSUPPORTED_LANGUAGE`, `NO_SPEECH`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSCRIPTION_FAILED`, `INVALID_REQUEST`.

## Troubleshooting

| Symptom | What to do |
|---|---|
| Sidebar says "Service offline" | Check `docker compose ps`. Feelings, Pictures, saved phrases and typing still work; press *Try to reconnect* once the backend is up |
| The first server transcription is slow | It is downloading the Whisper model (~470 MB for `small`). Later requests take a few seconds on CPU |
| "Whisper unavailable" | See the reason in `/api/config`. Without internet on first use, copy the `small` weights into the `whisper-models` volume; meanwhile type, or use Feelings and Pictures |
| Microphone does not start | Allow microphone access in the browser. Browsers only allow the microphone on `localhost` or HTTPS |
| Port 8080 or 8000 is in use | Set `FSA_WEB_PORT` / `FSA_API_PORT` in `.env` |

## Repository layout

```
├── backend/                FastAPI service
│   ├── app/                api, config, schemas, services (audio, transcription, intent)
│   ├── tests/              pytest suite
│   └── Dockerfile
├── src/                    React app
│   ├── landing/            landing page sections
│   ├── app/                communication app (screens, hooks, state)
│   ├── lib/                API client, speech, storage
│   ├── motion/ theme/      motion system and theme
├── ml/                     Tamil ASR: dataset preparation, benchmark, LoRA training, export
├── deploy/nginx.conf       static hosting and /api proxy
├── Dockerfile              frontend image
└── docker-compose.yml
```

## Research background

This prototype grows out of the FoundationSpeech-Aphasia research project, which explores speech foundation models (Wav2Vec 2.0, HuBERT, WavLM and the Whisper encoder) for aphasia research. Those representation models live in a separate research backend, are not yet evaluated for this task, and are **not** part of this app. This app uses Whisper only for speech recognition.
