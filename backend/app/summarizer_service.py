import logging
import torch
from transformers import pipeline, AutoTokenizer, AutoModelForSeq2SeqLM
from app.config import config

logger = logging.getLogger(__name__)

class SummarizerService:
    _instance = None
    _pipeline = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(SummarizerService, cls).__new__(cls)
        return cls._instance

    def load_model(self):
        """Loads the summarization model into memory."""
        if self._pipeline is None:
            logger.info(f"Loading summarization model '{config.SUMMARIZER_MODEL}'...")
            try:
                device_id = 0 if config.DEVICE == "cuda" and torch.cuda.is_available() else -1
                device = torch.device("cuda" if device_id == 0 else "cpu")

                tokenizer = AutoTokenizer.from_pretrained(config.SUMMARIZER_MODEL)
                model = AutoModelForSeq2SeqLM.from_pretrained(config.SUMMARIZER_MODEL).to(device)

                self._pipeline = pipeline(
                    "text2text-generation",
                    model=model,
                    tokenizer=tokenizer,
                    device=device_id,
                )
                logger.info("Summarization model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load Summarizer pipeline: {e}")

    def summarize(self, text: str) -> str:
        """
        Runs the summarization model on the provided text.
        Returns the summarized text.
        """
        if self._pipeline is None:
            logger.warning("Summarization pipeline not loaded — attempting lazy reload...")
            self.load_model()
        if self._pipeline is None:
            logger.error("Summarization pipeline still unavailable after retry.")
            return ""
            
        if not text or len(text.strip()) < 50:
            return "Not enough transcript to summarize yet."
            
        logger.info(f"Summarizing {len(text)} characters of transcript...")
        
        try:
            # max_length is capped, but we use dynamic max_length based on input size if it's short
            input_length = len(text.split())
            max_len = min(130, max(30, int(input_length * 0.6)))
            min_len = min(30, max(10, int(input_length * 0.2)))
            
            result = self._pipeline(text, max_new_tokens=max_len, do_sample=False, truncation=True)
            if result and len(result) > 0:
                summary = result[0].get("generated_text", "") or result[0].get("summary_text", "")
                logger.info("Summary generated successfully.")
                return summary
            return ""
        except Exception as e:
            logger.error(f"Summarization error: {e}")
            return "Failed to generate summary."

summarizer_service = SummarizerService()
