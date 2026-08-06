import os
import io
import wave
import numpy as np
import subprocess
import tempfile
import logging

logger = logging.getLogger(__name__)


def parse_audio_chunk(data: bytes) -> np.ndarray:
    """
    Parses incoming binary audio bytes (WAV container or raw 16-bit PCM)
    directly in memory into a 1D normalized Float32 NumPy array [-1.0, 1.0].
    No temporary files or disk I/O are used.
    """
    if not data:
        raise ValueError("Audio data chunk is empty")

    # Check if data contains a RIFF/WAV header
    if data[:4] == b"RIFF":
        with wave.open(io.BytesIO(data), "rb") as wf:
            n_channels = wf.getnchannels()
            sampwidth = wf.getsampwidth()
            frames = wf.readframes(wf.getnframes())

            if sampwidth == 2:  # Int16 PCM
                audio_int16 = np.frombuffer(frames, dtype=np.int16)
                audio_float32 = audio_int16.astype(np.float32) / 32768.0
            elif sampwidth == 4:  # Float32 PCM
                audio_float32 = np.frombuffer(frames, dtype=np.float32)
            else:
                raise ValueError(f"Unsupported sample width: {sampwidth}")

            if n_channels > 1:
                audio_float32 = audio_float32.reshape(-1, n_channels).mean(axis=1)

            return audio_float32
    else:
        # Raw 16-bit Int16 PCM without WAV header
        audio_int16 = np.frombuffer(data, dtype=np.int16)
        return audio_int16.astype(np.float32) / 32768.0



def get_ffmpeg_executable() -> str:
    """
    Returns the path to the ffmpeg executable.
    First checks system PATH ('ffmpeg'), then falls back to imageio_ffmpeg.
    """
    import shutil
    if shutil.which("ffmpeg"):
        return "ffmpeg"
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def save_audio_chunk(data: bytes) -> str:
    """
    Saves a raw binary audio chunk (webm/opus from the browser MediaRecorder)
    to a temporary file, then converts it to a 16 kHz mono WAV using ffmpeg.

    Returns the path to the converted WAV file.
    The original .webm temp file is deleted immediately after conversion.
    Raises ValueError if data is empty, or RuntimeError if ffmpeg fails.
    """
    if not data:
        raise ValueError("Audio chunk is empty")

    # 1. Write the raw webm bytes to a temp file
    webm_tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".webm")
    try:
        webm_tmp.write(data)
        webm_tmp.flush()
        webm_path = webm_tmp.name
    finally:
        webm_tmp.close()

    # 2. Convert to 16 kHz mono WAV (required by both faster-whisper & pyannote)
    wav_path = webm_path.replace(".webm", ".wav")
    ffmpeg_exe = get_ffmpeg_executable()
    try:
        result = subprocess.run(
            [
                ffmpeg_exe,
                "-y",               # overwrite output without asking
                "-i", webm_path,    # input: webm/opus
                "-ar", "16000",     # sample rate: 16 kHz
                "-ac", "1",         # channels: mono
                "-f", "wav",        # output format
                wav_path,
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            timeout=30,
        )
        if result.returncode != 0:
            err = result.stderr.decode("utf-8", errors="replace")
            raise RuntimeError(f"ffmpeg conversion failed: {err}")
    finally:
        # Always clean up the webm file; we only need the wav from here on
        try:
            os.remove(webm_path)
        except OSError:
            pass

    logger.debug("Converted webm → wav: %s", wav_path)
    return wav_path


def cleanup_audio_chunk(file_path: str):
    """
    Deletes the temporary WAV audio file.
    """
    try:
        if file_path and os.path.exists(file_path):
            os.remove(file_path)
    except Exception as e:
        logger.error("Failed to cleanup temp file %s: %s", file_path, e)
