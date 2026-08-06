# Local AI Meeting Intelligence Backend

This FastAPI backend orchestrates multiple local AI models to process live meeting audio from the Chrome extension and return rich meeting intelligence in real-time.

## Current Features
* **Speech-to-Text**: Converts audio streams into text instantly using `faster-whisper`.
* **Speaker Diarization**: Tags the transcript with speaker identities (e.g., Speaker 0, Speaker 1) using `pyannote.audio`.
* **Live Summarization**: Abstracts rolling transcripts into a concise summary every 60 seconds using `facebook/bart-large-cnn`.
* **Decision Detection**: Extracts finalized decisions from the live transcript without duplicates using `google/flan-t5-base`.
* **Topic Segmentation**: Monitors semantic shifts in conversation using `sentence-transformers/all-MiniLM-L6-v2` to chop the meeting into navigable topic chapters.

## Prerequisites

1. **Python 3.11+**
2. **FFmpeg** (Required by `faster-whisper` for audio decoding)
3. **HuggingFace Token** (Required by `pyannote.audio` for gated model weights)

### HuggingFace Setup
1. Create an account at [Hugging Face](https://huggingface.co/).
2. Visit [pyannote/speaker-diarization-3.1](https://huggingface.co/pyannote/speaker-diarization-3.1) and accept the user conditions.
3. Visit [pyannote/segmentation-3.0](https://huggingface.co/pyannote/segmentation-3.0) and accept the conditions (required underlying model).
4. Go to your [Hugging Face Settings](https://huggingface.co/settings/tokens) and generate an Access Token (Read access).
5. Create a `.env` file in this `backend` directory and add your token:
   ```env
   HF_TOKEN=hf_your_token_here
   ```

### Installing FFmpeg (Windows)
1. Download `ffmpeg-release-essentials.zip` from [gyan.dev](https://www.gyan.dev/ffmpeg/builds/).
2. Extract to `C:\ffmpeg` and add `C:\ffmpeg\bin` to your System Environment Variables (`Path`).

## Installation

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

## Running the Server

```bash
uvicorn app.main:app --reload
```

When you start the server, you will see it load Whisper, Pyannote, BART, and FLAN-T5 models into memory sequentially to ensure zero-latency inference during your meeting.
