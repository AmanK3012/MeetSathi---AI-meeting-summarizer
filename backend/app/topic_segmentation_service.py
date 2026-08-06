import logging
import torch
from sentence_transformers import SentenceTransformer, util
from app.config import config
from app.summarizer_service import summarizer_service
from app.decision_service import decision_service

logger = logging.getLogger(__name__)

class TopicSegmentationService:
    _instance = None
    _model = None
    _previous_embedding = None
    
    # State for accumulating a topic block
    _current_topic_text = ""
    _current_topic_start = "00:00:00"

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(TopicSegmentationService, cls).__new__(cls)
        return cls._instance

    def load_model(self):
        """Loads the sentence-transformers model into memory."""
        if self._model is None:
            logger.info(f"Loading Topic Embedding model '{config.TOPIC_EMBEDDING_MODEL}'...")
            try:
                device = "cuda" if config.DEVICE == "cuda" and torch.cuda.is_available() else "cpu"
                self._model = SentenceTransformer(config.TOPIC_EMBEDDING_MODEL, device=device)
                logger.info("Topic Embedding model loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load Topic Embedding model: {e}")

    def generate_topic_metadata(self, text: str) -> tuple:
        """
        Uses existing loaded LLMs to generate a short title and a summary for the segmented topic.
        Returns (title, summary).
        """
        summary = summarizer_service.summarize(text)
        
        title = "Meeting Discussion"
        if decision_service._pipeline is not None:
            # Re-use FLAN-T5 for a short title extraction
            prompt = (
                f"Read the following meeting transcript and provide a very short, 2 to 5 word title for the topic being discussed.\n\n"
                f"Transcript: {text}\n\nTitle:"
            )
            try:
                result = decision_service._pipeline(prompt, max_new_tokens=10, do_sample=False)
                if result and len(result) > 0:
                    title = result[0].get("generated_text", "").strip()
            except Exception as e:
                logger.error(f"Failed to generate title: {e}")
                
        return title, summary

    def analyze_window(self, new_transcript_chunk: str, current_timestamp_str: str) -> dict:
        """
        Analyzes a new transcript chunk. If the semantic similarity to the previous chunk drops below
        a threshold, it finalizes the previous topic block and starts a new one.
        Returns a finalized topic dict if a shift occurred, else None.
        """
        if self._model is None:
            logger.warning("Topic Embedding model not loaded — attempting lazy reload...")
            self.load_model()
        if self._model is None:
            logger.error("Topic Embedding model still unavailable after retry.")
            return None
            
        if not new_transcript_chunk or len(new_transcript_chunk.strip()) < 30:
            return None
            
        logger.info(f"Analyzing {len(new_transcript_chunk)} characters for topic shift...")
        
        # Calculate embedding for the new chunk
        current_embedding = self._model.encode(new_transcript_chunk, convert_to_tensor=True)
        
        finalized_topic = None
        
        if self._previous_embedding is not None:
            # Compare with previous chunk
            cosine_score = util.cos_sim(self._previous_embedding, current_embedding).item()
            logger.info(f"Topic Similarity Score: {cosine_score:.2f}")
            
            # If similarity drops below threshold AND we have accumulated enough text for a topic
            if cosine_score < config.TOPIC_SIMILARITY_THRESHOLD and len(self._current_topic_text) > 100:
                logger.info("Topic shift detected! Generating topic metadata...")
                
                # Generate title and summary for the completed block
                title, summary = self.generate_topic_metadata(self._current_topic_text)
                
                finalized_topic = {
                    "title": title,
                    "start": self._current_topic_start,
                    "end": current_timestamp_str,
                    "summary": summary
                }
                
                # Reset the block accumulator for the next topic
                self._current_topic_text = new_transcript_chunk
                self._current_topic_start = current_timestamp_str
            else:
                # Still on the same topic, accumulate text
                self._current_topic_text += f" {new_transcript_chunk}"
        else:
            # First window initialization
            self._current_topic_text = new_transcript_chunk
            self._current_topic_start = current_timestamp_str
            
        # Update previous embedding
        self._previous_embedding = current_embedding
        
        return finalized_topic
        
    def reset_state(self):
        """Resets the topic tracker. Call this when a new meeting starts."""
        self._previous_embedding = None
        self._current_topic_text = ""
        self._current_topic_start = "00:00:00"

topic_segmentation_service = TopicSegmentationService()
