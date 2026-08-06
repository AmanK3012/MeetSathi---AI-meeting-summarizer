# Google Meet AI Meeting Summarizer

A fully local, private AI meeting intelligence tool that captures Google Meet audio and provides real-time transcription, speaker diarization, summaries, decision extraction, and topic segmentation.

**Privacy-First:** This tool does NOT use OpenAI, Gemini, or any cloud APIs. All processing runs entirely locally on your machine.

---

## 🚀 Current Features

Currently, this application performs the following actions in real-time during a Google Meet:

1. **Audio Capture**: A Chrome Extension captures the raw audio directly from the Google Meet tab using Manifest V3 APIs.
2. **Live Transcription**: Converts speech to text locally using `faster-whisper`.
3. **Speaker Diarization**: Identifies who is speaking (e.g., "Speaker 0", "Speaker 1") using `pyannote.audio` and attaches it to the live transcript.
4. **Meeting Summarization**: Maintains a rolling buffer of the transcript and generates an abstractive summary every 60 seconds using `facebook/bart-large-cnn`.
5. **Decision Detection**: Analyzes the conversation every 45 seconds using `google/flan-t5-base` to automatically extract and list any finalized decisions made by the team, avoiding duplicates.
6. **Topic Segmentation**: Monitors the mathematical semantic drift of the conversation using `sentence-transformers/all-MiniLM-L6-v2`. When the topic shifts, it automatically titles the new topic chapter and adds it to the timeline. Clicking a topic smooth-scrolls you back to that moment in the transcript!
7. **Speaker Name Resolution**: The Chrome content script uses a `MutationObserver` to watch Google Meet's DOM for active-speaker changes in real-time. It streams `{ participantName, timestamp }` events to the backend over a second WebSocket. The backend aligns these DOM timestamps against pyannote's diarization timestamps to build a stable `SPEAKER_00 → Alice` mapping. All downstream panels (transcript, summary, decisions, topics) automatically display real participant names — no voice recognition models required.

---

## 🏗️ Architecture

The project is split into two halves:

* **`meeting-extension/`**: A React + TypeScript Chrome Extension that handles the UI panels and pipes tab audio through a WebSocket.
* **`backend/`**: A modular FastAPI Python server that orchestrates 4 distinct AI models simultaneously to process the incoming audio and text.

---

## 🛠️ Quick Start

### 1. Setup the Backend
Please see the [backend/README.md](./backend/README.md) for detailed instructions on configuring your HuggingFace Token, installing FFmpeg, and starting the Uvicorn server.

### 2. Install the Extension
1. Navigate to `meeting-extension/`.
2. Run `npm install` and then `npm run build`.
3. Open Chrome and navigate to `chrome://extensions/`.
4. Enable **Developer mode**.
5. Click **Load unpacked** and select the `meeting-extension/dist` folder.

### 3. Run a Meeting
1. Ensure the Python backend is running.
2. Join a Google Meet.
3. Open the Extension popup and click **Start Recording**.
4. Speak, and watch the AI models populate the Live Transcript, Decisions, Topics, and Summaries in real-time!
