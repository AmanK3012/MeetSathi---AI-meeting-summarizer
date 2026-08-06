from typing import Union
import numpy as np
import logging
import torch
from pyannote.audio import Pipeline
from app.config import config

logger = logging.getLogger(__name__)

class DiarizationService:
    _instance = None
    _pipeline = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(DiarizationService, cls).__new__(cls)
        return cls._instance

    def load_model(self):
        """Loads the Pyannote diarization pipeline into memory."""
        if self._pipeline is None:
            if not config.HF_TOKEN:
                logger.error("HF_TOKEN is missing! Pyannote requires a HuggingFace token to download models.")
                return

            logger.info("Loading pyannote diarization pipeline...")
            try:
                self._pipeline = Pipeline.from_pretrained(
                    "pyannote/speaker-diarization-3.1",
                    token=config.HF_TOKEN
                )
                
                # Move to GPU if available and requested
                if config.DEVICE == "cuda" and torch.cuda.is_available():
                    self._pipeline.to(torch.device("cuda"))
                    
                logger.info("Diarization pipeline loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load Pyannote pipeline: {e}")

    def diarize(self, audio: Union[np.ndarray, str], sample_rate: int = 16000):
        """
        Runs the diarization pipeline on the provided audio file or numpy array.
        Returns a list of dicts: [{'speaker': 'Speaker_00', 'start': 0.0, 'end': 2.5}, ...]
        """
        if self._pipeline is None:
            logger.warning("Diarization pipeline not loaded — attempting lazy reload...")
            self.load_model()
        if self._pipeline is None:
            raise RuntimeError("Diarization pipeline is not loaded.")
        
        logger.info("Running diarization...")
        if isinstance(audio, np.ndarray):
            waveform = torch.from_numpy(audio).unsqueeze(0)
            diarization_input = {"waveform": waveform, "sample_rate": sample_rate}
        else:
            diarization_input = audio

        diarization = self._pipeline(diarization_input)
        
        segments = []
        # pyannote returns an Annotation object which can be iterated
        for turn, _, speaker in diarization.itertracks(yield_label=True):
            segments.append({
                "speaker": speaker,          # raw pyannote label e.g. "SPEAKER_00"
                "start": turn.start,
                "end": turn.end
            })
            
        return segments

diarization_service = DiarizationService()
