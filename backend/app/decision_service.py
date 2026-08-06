import logging
import torch
import time
from transformers import pipeline
from app.config import config

logger = logging.getLogger(__name__)

class DecisionService:
    _instance = None
    _pipeline = None
    _past_decisions = []

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(DecisionService, cls).__new__(cls)
        return cls._instance

    def load_model(self):
        """Loads the instruction-tuned decision extraction model into memory."""
        if self._pipeline is None:
            logger.info(f"Loading decision extraction model '{config.DECISION_MODEL}'...")
            try:
                device_id = 0 if config.DEVICE == "cuda" and torch.cuda.is_available() else -1
                
                try:
                    self._pipeline = pipeline(
                        model=config.DECISION_MODEL,
                        device=device_id
                    )
                except Exception:
                    self._pipeline = pipeline(
                        "text-generation",
                        model=config.DECISION_MODEL,
                        device=device_id
                    )
                logger.info("Decision extraction model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load Decision pipeline: {e}")

    def is_duplicate(self, new_decision: str) -> bool:
        """Simple deduplication logic to prevent repeating identical decisions."""
        new_clean = new_decision.lower().strip()
        for past in self._past_decisions:
            past_clean = past.lower().strip()
            # Simple substring matching or high overlap check
            if new_clean in past_clean or past_clean in new_clean:
                return True
            # Check for high word overlap
            new_words = set(new_clean.split())
            past_words = set(past_clean.split())
            if len(new_words) > 0 and len(new_words.intersection(past_words)) / len(new_words) > 0.8:
                return True
        return False

    def detect_decisions(self, transcript_chunk: str, participants: list, timestamp_str: str):
        """
        Runs the extraction model on a recent window of transcript.
        Returns a decision dictionary or None.
        """
        if self._pipeline is None:
            logger.warning("Decision pipeline not loaded — attempting lazy reload...")
            self.load_model()
        if self._pipeline is None:
            logger.error("Decision pipeline still unavailable after retry.")
            return None
            
        if not transcript_chunk or len(transcript_chunk.strip()) < 30:
            return None
            
        logger.info(f"Analyzing {len(transcript_chunk)} characters for decisions...")
        
        # Zero-shot prompt for FLAN-T5
        prompt = (
            f"Read the following meeting transcript and extract the final decision made. "
            f"If no decision was made, reply exactly with 'None'.\n\n"
            f"Transcript: {transcript_chunk}\n\nDecision:"
        )
        
        try:
            result = self._pipeline(prompt, max_new_tokens=50, do_sample=False)
            
            if result and len(result) > 0:
                decision_text = result[0].get("generated_text", "").strip()
                
                # Check if model detected 'None' or empty
                if not decision_text or decision_text.lower() in ["none", "none.", "no decision"]:
                    return None
                    
                # Check for duplicates
                if self.is_duplicate(decision_text):
                    logger.info("Duplicate decision detected and ignored.")
                    return None
                    
                # Record successful unique decision
                self._past_decisions.append(decision_text)
                
                # Keep cache small
                if len(self._past_decisions) > 50:
                    self._past_decisions.pop(0)
                    
                # We mock a high confidence score for now since FLAN-T5 pipeline 
                # text2text doesn't easily expose sequence probabilities without raw model outputs
                decision_obj = {
                    "decision": decision_text,
                    "confidence": 0.92,
                    "participants": participants,
                    "timestamp": timestamp_str
                }
                
                logger.info(f"Decision extracted: {decision_text}")
                return decision_obj
                
            return None
        except Exception as e:
            logger.error(f"Decision extraction error: {e}")
            return None

decision_service = DecisionService()
