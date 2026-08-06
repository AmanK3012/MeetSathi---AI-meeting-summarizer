import { useState, useRef, useCallback } from 'react';
import { backendService } from '../services/BackendService';

// How long each recording chunk should be (ms).
// 6000 ms (6 seconds) for optimal Whisper model context retention.
const CHUNK_MS = 6000;

function encodeWAV(samples: Float32Array, sampleRate: number): ArrayBuffer {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    /* RIFF identifier */
    writeString(view, 0, 'RIFF');
    /* RIFF chunk length */
    view.setUint32(4, 36 + samples.length * 2, true);
    /* RIFF type */
    writeString(view, 8, 'WAVE');
    /* format chunk identifier */
    writeString(view, 12, 'fmt ');
    /* format chunk length */
    view.setUint32(16, 16, true);
    /* sample format (raw PCM = 1) */
    view.setUint16(20, 1, true);
    /* channel count (mono = 1) */
    view.setUint16(22, 1, true);
    /* sample rate */
    view.setUint32(24, sampleRate, true);
    /* byte rate (sample rate * block align) */
    view.setUint32(28, sampleRate * 2, true);
    /* block align (channel count * bytes per sample) */
    view.setUint16(32, 2, true);
    /* bits per sample */
    view.setUint16(34, 16, true);
    /* data chunk identifier */
    writeString(view, 36, 'data');
    /* data chunk length */
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }

    return buffer;
}

function writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
    }
}

export function useAudioRecorder() {
    const [isRecording, setIsRecording] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const streamRef        = useRef<MediaStream | null>(null);
    const micStreamRef     = useRef<MediaStream | null>(null);
    const audioCtxRef      = useRef<AudioContext | null>(null);
    const processorRef     = useRef<ScriptProcessorNode | null>(null);
    const pcmBuffersRef    = useRef<Float32Array[]>([]);
    const cycleRef         = useRef<ReturnType<typeof setInterval> | null>(null);
    const stoppingRef      = useRef(false);

    const startRecording = useCallback(async () => {
        try {
            setError(null);
            stoppingRef.current = false;
            pcmBuffersRef.current = [];

            // 1. Create AudioContext configured at 16 kHz sample rate
            const ctx = new AudioContext({ sampleRate: 16000 });
            audioCtxRef.current = ctx;

            // 2. Request microphone access
            let micStream: MediaStream | null = null;
            try {
                micStream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                });
                micStreamRef.current = micStream;
                console.log('Microphone captured successfully');
            } catch (micErr) {
                const errName = micErr instanceof DOMException ? micErr.name : 'Unknown';
                const errMsg = micErr instanceof Error ? micErr.message : String(micErr);
                console.warn(`Microphone not captured: ${errName} - ${errMsg}`);
                setError(`Microphone access denied (${errName}). Local voice will not be transcribed.`);
            }

            // 3. Capture tab audio
            chrome.tabCapture.capture({ audio: true, video: false }, async (tabStream: MediaStream | null) => {
                if (chrome.runtime.lastError) {
                    const errMsg = chrome.runtime.lastError.message || 'Failed to capture tab';
                    setError(errMsg);
                    console.error('Tab Capture Error:', chrome.runtime.lastError);
                    if (micStream) micStream.getTracks().forEach(t => t.stop());
                    return;
                }
                if (!tabStream) {
                    setError('No stream received');
                    if (micStream) micStream.getTracks().forEach(t => t.stop());
                    return;
                }

                console.log('Tab Capture Started');
                streamRef.current = tabStream;

                if (ctx.state === 'suspended') {
                    ctx.resume().catch(e => console.warn('Failed to resume AudioContext:', e));
                }

                const dest = ctx.createMediaStreamDestination();
                const tabSource = ctx.createMediaStreamSource(tabStream);
                
                // Route tab audio to system speakers so the user can hear the meeting
                tabSource.connect(ctx.destination);

                if (micStream) {
                    const tabGain = ctx.createGain();
                    const micGain = ctx.createGain();
                    tabGain.gain.value = 0.8;
                    micGain.gain.value = 1.5;

                    tabSource.connect(tabGain);
                    tabGain.connect(dest);

                    const micSource = ctx.createMediaStreamSource(micStream);
                    micSource.connect(micGain);
                    micGain.connect(dest);
                    console.log('Audio mixed: tab (0.8) + mic (1.5)');
                } else {
                    tabSource.connect(dest);
                }

                // Create ScriptProcessor for 16kHz PCM audio collection
                const processor = ctx.createScriptProcessor(4096, 1, 1);
                processorRef.current = processor;

                const mixedSource = ctx.createMediaStreamSource(dest.stream);
                mixedSource.connect(processor);

                const dummyGain = ctx.createGain();
                dummyGain.gain.value = 0;
                processor.connect(dummyGain);
                dummyGain.connect(ctx.destination);

                processor.onaudioprocess = (e) => {
                    if (stoppingRef.current) return;
                    const input = e.inputBuffer.getChannelData(0);
                    pcmBuffersRef.current.push(new Float32Array(input));
                };

                await backendService.connect();

                // Periodic chunk dispatch every CHUNK_MS
                cycleRef.current = setInterval(() => {
                    if (stoppingRef.current) return;
                    const buffers = pcmBuffersRef.current;
                    pcmBuffersRef.current = [];

                    if (buffers.length > 0) {
                        const totalSamples = buffers.reduce((acc, b) => acc + b.length, 0);
                        const merged = new Float32Array(totalSamples);
                        let offset = 0;
                        for (const buf of buffers) {
                            merged.set(buf, offset);
                            offset += buf.length;
                        }

                        if (merged.length > 0) {
                            const wavBuffer = encodeWAV(merged, ctx.sampleRate || 16000);
                            console.log(`Sending 16kHz PCM WAV chunk: ${wavBuffer.byteLength} bytes (${(merged.length / (ctx.sampleRate || 16000)).toFixed(2)}s)`);
                            backendService.sendAudioChunk(wavBuffer);
                        }
                    }
                }, CHUNK_MS);

                setIsRecording(true);
            });
        } catch (err) {
            console.error('Error starting capture:', err);
            setError(err instanceof Error ? err.message : String(err));
        }
    }, []);

    const stopRecording = useCallback(() => {
        stoppingRef.current = true;

        if (cycleRef.current) {
            clearInterval(cycleRef.current);
            cycleRef.current = null;
        }

        if (processorRef.current) {
            processorRef.current.onaudioprocess = null;
            processorRef.current.disconnect();
            processorRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        if (micStreamRef.current) {
            micStreamRef.current.getTracks().forEach(track => track.stop());
            micStreamRef.current = null;
        }

        if (audioCtxRef.current) {
            audioCtxRef.current.close().catch(console.error);
            audioCtxRef.current = null;
        }

        pcmBuffersRef.current = [];
        backendService.disconnect();
        setIsRecording(false);
    }, []);

    return { isRecording, startRecording, stopRecording, error };
}
