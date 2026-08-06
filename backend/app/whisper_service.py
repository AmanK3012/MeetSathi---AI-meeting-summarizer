import sys
import os

if sys.platform == "win32":
    # Add nvidia CUDA DLL directories to Python search path on Windows
    base_dir = os.path.dirname(os.path.dirname(sys.executable))
    site_packages = os.path.join(base_dir, "Lib", "site-packages")
    for pkg in ["cublas", "cudnn"]:
        bin_dir = os.path.join(site_packages, "nvidia", pkg, "bin")
        if os.path.exists(bin_dir):
            try:
                os.add_dll_directory(bin_dir)
            except Exception:
                pass
            os.environ["PATH"] = bin_dir + os.path.pathsep + os.environ.get("PATH", "")

from typing import Union
import numpy as np
import logging
from faster_whisper import WhisperModel
from app.config import config

logger = logging.getLogger(__name__)

class WhisperService:
    _instance = None
    _model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(WhisperService, cls).__new__(cls)
        return cls._instance

    def load_model(self):
        """Loads the Whisper model into memory if not already loaded."""
        if self._model is None:
            logger.info(f"Loading faster-whisper model '{config.MODEL_SIZE}' on {config.DEVICE} ({config.COMPUTE_TYPE})...")
            self._model = WhisperModel(
                config.MODEL_SIZE, 
                device=config.DEVICE, 
                compute_type=config.COMPUTE_TYPE
            )
            logger.info("Whisper Model Loaded")

    def transcribe(self, audio: Union[np.ndarray, str]):
        """Transcribes the given audio file or numpy array using the loaded model."""
        if self._model is None:
            logger.warning("Whisper model not loaded — attempting lazy reload...")
            self.load_model()
        if self._model is None:
            raise RuntimeError("Whisper model is not loaded.")
        
        logger.info("Transcribing...")
        segments, info = self._model.transcribe(
            audio,
            language="en",
            beam_size=config.BEAM_SIZE,
            word_timestamps=True,
            vad_filter=False,
            condition_on_previous_text=config.CONDITION_ON_PREVIOUS_TEXT,
            no_speech_threshold=0.6,
            log_prob_threshold=-1.0,
            compression_ratio_threshold=2.4,
            temperature=0.0,
        )
        
        HALLUCINATION_PHRASES = {
            "thank you", "thank you.", "thank you very much.", "thank you for watching.",
            "subtitles by", "subtitles", "bye", "you", "thanks for watching", "thanks."
        }

        results = []
        for segment in segments:
            text = segment.text.strip()
            if not text:
                continue
            if text.lower() in HALLUCINATION_PHRASES:
                if getattr(segment, "no_speech_prob", 0.0) > 0.25 or (segment.end - segment.start) < 1.2:
                    logger.info(f"Skipping silence hallucination: '{text}'")
                    continue
            results.append({
                "start": segment.start,
                "end": segment.end,
                "text": text,
                "words": [{"start": w.start, "end": w.end, "word": w.word} for w in segment.words] if getattr(segment, 'words', None) else []
            })
            
        logger.info("Transcript Generated")
        return results

whisper_service = WhisperService()
