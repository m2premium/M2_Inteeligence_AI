/**
 * M2 Intelligence AI - Audio & Voice Service
 *
 * Provides ChatGPT-grade multilingual Speech-to-Text (STT) and natural Text-to-Speech (TTS):
 * - MediaRecorder + Gemini Speech Transcription (/api/ai/transcribe -> gemini-3.5-transcribe)
 *   for accurate voice input in Hausa, English, Arabic, French, and mixed languages.
 * - Natural human-sounding Gemini TTS (/api/ai/tts -> gemini-3.8-flash-lite-tts WAV playback)
 *   with clean conversational text preparation, full stop/interrupt control, and offline Web Speech fallback.
 * - Real-time microphone audio RMS level monitoring for reactive Voice Mode UI.
 */

import type { VoiceInputResult, AudioSynthesisResult, SpeechSynthesisOptions } from '../contracts/multimodal.js';
import type { IDeepNeuralIntelligenceEngine } from '../contracts/layers.js';

export type GeminiVoiceName = 'Kore' | 'Zephyr';

export interface ActiveAudioCapture {
  stop: () => Promise<{ blob: Blob; mimeType: string; durationMs: number }>;
  cancel: () => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

export function looksLikeHausaSpeech(text: string): boolean {
  if (!text) return false;
  if (/[ɓɗƙƴƁƊƘƳ]/.test(text)) return true;
  const lower = text.toLowerCase();
  const matches = lower.match(
    /\b(sannu|yauwa|yawwa|madalla|barka|nagode|na gode|ina|muna|yaya|menene|minene|wace|wane|yanzu|gaskiya|sosai|taimaka|magana|turanci|hausa|kuma|amma|saboda|cikin|akan|don allah|kar ka|kar ki|bari mu|duba|wallahi|kwarai)\b/g
  );
  return (matches?.length ?? 0) >= 2 || /\b(sannu|yauwa|yawwa|madalla|menene|minene|taimaka min|don allah|na gode)\b/i.test(lower);
}

export function cleanTextForSpeech(raw: string): string {
  const isHausa = looksLikeHausaSpeech(raw);
  const codeSpokenNote = isHausa
    ? ' Na saka code ɗin a cikin chat. '
    : ' I have included the code snippet in the chat. ';

  return raw
    .replace(/```[a-zA-Z0-9_-]*\n[\s\S]*?```/g, codeSpokenNote)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/\|/g, ', ')
    .replace(/[*_~`]+/g, '')
    .replace(/\s+&\s+/g, isHausa ? ' da ' : ' and ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export class AudioVoiceService {
  private isListening = false;
  private activeRecognition: any = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentAudioUrl: string | null = null;
  private speechAbortController: AbortController | null = null;

  constructor(_neuralEngine?: IDeepNeuralIntelligenceEngine) {}

  /**
   * Transcribes an audio recording using server-side Gemini transcription (gemini-3.5-transcribe).
   * Accurately supports Hausa, English, Arabic, French, and multilingual speech.
   */
  public async transcribeAudio(
    audioData: Blob | ArrayBuffer,
    mimeType: string = 'audio/webm',
    languageHint: string = 'auto'
  ): Promise<VoiceInputResult> {
    let buffer: ArrayBuffer;
    let resolvedMime = mimeType;

    if (audioData instanceof ArrayBuffer) {
      buffer = audioData;
    } else {
      buffer = await audioData.arrayBuffer();
      if (audioData.type) resolvedMime = audioData.type;
    }

    const byteLength = buffer.byteLength;
    const estimatedDurationMs = Math.max(500, Math.round((byteLength / 16000) * 1000));

    if (byteLength < 64) {
      return {
        transcript: '',
        audioDurationMs: 0,
        confidence: 0,
        language: languageHint,
        isFinal: true,
        words: [],
      };
    }

    const audioBase64 = arrayBufferToBase64(buffer);
    const res = await fetch('/api/ai/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: resolvedMime,
        languageHint,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.error || `Audio transcription failed (HTTP ${res.status}).`);
    }

    const transcript = String(data.transcript || '').trim();
    const words = transcript
      ? transcript.split(/\s+/).map((w, i, arr) => ({
          word: w,
          startMs: Math.round((i / arr.length) * estimatedDurationMs),
          endMs: Math.round(((i + 1) / arr.length) * estimatedDurationMs),
        }))
      : [];

    return {
      transcript,
      audioDurationMs: estimatedDurationMs,
      confidence: transcript ? 0.98 : 0,
      language: languageHint,
      isFinal: true,
      words,
    };
  }

  /**
   * Starts microphone audio capture via MediaRecorder with optional RMS audio level callback.
   * Works across Chrome, Safari, Firefox, and mobile browsers for any language (Hausa, English, etc.).
   */
  public async startAudioCapture(onLevel?: (level: number) => void): Promise<ActiveAudioCapture> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone access is not available in this browser or context.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
    const selectedMime =
      typeof MediaRecorder !== 'undefined'
        ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ''
        : '';

    const recorder = selectedMime ? new MediaRecorder(stream, { mimeType: selectedMime }) : new MediaRecorder(stream);
    const chunks: BlobPart[] = [];
    const startedAt = Date.now();

    let audioCtx: AudioContext | null = null;
    let rafId: number | null = null;

    if (onLevel && typeof AudioContext !== 'undefined') {
      try {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (!audioCtx) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length / 255;
          onLevel(Math.min(1, avg * 2.2));
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        // Level metering optional
      }
    }

    const cleanupMedia = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      stream.getTracks().forEach((track) => track.stop());
      this.isListening = false;
    };

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    this.isListening = true;
    recorder.start(150);

    return {
      stop: () =>
        new Promise((resolve) => {
          const durationMs = Math.max(100, Date.now() - startedAt);
          if (recorder.state === 'inactive') {
            const mime = recorder.mimeType || selectedMime || 'audio/webm';
            cleanupMedia();
            resolve({ blob: new Blob(chunks, { type: mime }), mimeType: mime, durationMs });
            return;
          }
          recorder.onstop = () => {
            const mime = recorder.mimeType || selectedMime || 'audio/webm';
            cleanupMedia();
            resolve({ blob: new Blob(chunks, { type: mime }), mimeType: mime, durationMs });
          };
          recorder.stop();
        }),
      cancel: () => {
        try {
          if (recorder.state !== 'inactive') {
            recorder.onstop = null;
            recorder.stop();
          }
        } catch {
          // ignore
        }
        cleanupMedia();
      },
    };
  }

  /**
   * Optional browser live Web Speech recognition helper.
   */
  public startSpeechRecognition(
    onResult: (result: VoiceInputResult) => void,
    onError: (err: string) => void,
    lang?: string
  ): () => void {
    if (typeof window === 'undefined') {
      onError('SpeechRecognition is only available in browser environments.');
      return () => {};
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      onError('Web Speech API is not supported in this browser.');
      return () => {};
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = lang || navigator.language || 'en-US';

      recognition.onstart = () => {
        this.isListening = true;
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';
        let conf = 0.95;

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
            conf = event.results[i][0].confidence || 0.95;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const text = finalTranscript || interimTranscript;
        if (text) {
          onResult({
            transcript: text.trim(),
            audioDurationMs: 1500,
            confidence: conf,
            language: recognition.lang,
            isFinal: Boolean(finalTranscript),
          });
        }
      };

      recognition.onerror = (event: any) => {
        this.isListening = false;
        onError(event.error || 'Speech recognition error.');
      };

      recognition.onend = () => {
        this.isListening = false;
      };

      recognition.start();
      this.activeRecognition = recognition;

      return () => {
        try {
          recognition.stop();
        } catch {
          // Ignore
        }
        this.isListening = false;
      };
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
      return () => {};
    }
  }

  /**
   * Stops any active speech playback or in-flight TTS request immediately.
   */
  public stopSpeech(): void {
    if (this.speechAbortController) {
      this.speechAbortController.abort();
      this.speechAbortController = null;
    }
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.currentAudio = null;
    }
    if (this.currentAudioUrl) {
      try {
        URL.revokeObjectURL(this.currentAudioUrl);
      } catch {
        // ignore
      }
      this.currentAudioUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Synthesizes natural conversational speech via server-side Gemini TTS (gemini-3.8-flash-lite-tts),
   * falling back to browser Web Speech API only when offline or if server TTS is unavailable.
   */
  public async synthesizeSpeech(
    text: string,
    options?: SpeechSynthesisOptions & { style?: string }
  ): Promise<AudioSynthesisResult> {
    this.stopSpeech();

    const cleanText = cleanTextForSpeech(text);
    const rate = options?.rate ?? 1.0;
    const allowedVoices = new Set(['Kore', 'Zephyr']);
    const voiceName: GeminiVoiceName =
      options?.voiceName && allowedVoices.has(options.voiceName)
        ? (options.voiceName as GeminiVoiceName)
        : 'Kore';
    const wordCount = Math.max(1, cleanText.split(/\s+/).length);
    const estimatedDurationMs = Math.max(800, Math.round((wordCount / (150 * rate)) * 60 * 1000));

    if (!cleanText) {
      return {
        durationMs: 0,
        spokenText: '',
        voiceUsed: voiceName,
        synthesisMethod: 'neural_audio_stream',
      };
    }

    const isHausaSpeech = looksLikeHausaSpeech(cleanText);
    const localizedDefaultStyle = isHausaSpeech
      ? 'Warm, relaxed Northern Nigerian female voice speaking natural conversational Hausa with crisp pronunciation of hooked letters ɓ, ɗ, ƙ, ƴ, friendly human intonation, subtle breath pauses, and effortless Hausa-English code-switching'
      : 'Warm, relaxed, unhurried female voice speaking like a thoughtful human friend in real conversation—natural contractions, gentle breath pauses, varied pitch and cadence';

    const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
    if (isOnline && typeof fetch === 'function' && typeof Audio !== 'undefined') {
      const controller = new AbortController();
      this.speechAbortController = controller;

      try {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            voiceName,
            style: options?.style?.trim() || localizedDefaultStyle,
          }),
          signal: controller.signal,
        });

        const data = await res.json().catch(() => null);
        if (controller.signal.aborted) {
          return {
            durationMs: 0,
            spokenText: cleanText,
            voiceUsed: voiceName,
            synthesisMethod: 'neural_audio_stream',
          };
        }

        if (res.ok && data?.success && data.audioBase64) {
          const binary = atob(data.audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const wavBlob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
          const objectUrl = URL.createObjectURL(wavBlob);
          this.currentAudioUrl = objectUrl;

          const audio = new Audio(objectUrl);
          audio.playbackRate = Math.max(0.75, Math.min(1.5, rate));
          this.currentAudio = audio;

          return await new Promise<AudioSynthesisResult>((resolve) => {
            const finish = () => {
              const durationMs =
                Number.isFinite(audio.duration) && audio.duration > 0
                  ? Math.round(audio.duration * 1000)
                  : estimatedDurationMs;
              this.stopSpeech();
              resolve({
                durationMs,
                spokenText: cleanText,
                voiceUsed: `Gemini TTS (${data.voiceName || voiceName})`,
                synthesisMethod: 'neural_audio_stream',
              });
            };

            audio.onended = finish;
            audio.onerror = finish;
            audio.play().catch(finish);
          });
        }
      } catch (err: any) {
        if (controller.signal.aborted || err?.name === 'AbortError') {
          return {
            durationMs: 0,
            spokenText: cleanText,
            voiceUsed: voiceName,
            synthesisMethod: 'neural_audio_stream',
          };
        }
        console.warn('[AudioVoiceService] Server TTS unavailable, falling back to browser speech:', err);
      } finally {
        if (this.speechAbortController === controller) {
          this.speechAbortController = null;
        }
      }
    }

    // Browser Web Speech fallback
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return new Promise<AudioSynthesisResult>((resolve) => {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.lang = isHausaSpeech ? 'ha-NG' : 'en-NG';
          utterance.rate = Math.max(0.5, Math.min(2.0, rate));
          utterance.pitch = Math.max(0.5, Math.min(1.5, options?.pitch ?? 1.0));
          utterance.volume = Math.max(0.0, Math.min(1.0, options?.volume ?? 1.0));

          const voices = window.speechSynthesis.getVoices();
          if (voices.length > 0) {
            const femalePattern =
              /(female|samantha|victoria|karen|moira|tessa|fiona|zira|aria|jenny|ava|allison|hazel|susan|libby|sonia|emma|nathalie|amelie|google uk english female|google us english)/i;
            const malePattern =
              /\b(male|david|mark|daniel|alex|fred|george|arthur|ryan|thomas|oliver|guy|andrew|eric|christopher|roger|steffan|brian|william)\b/i;
            const langPrefix = isHausaSpeech ? 'ha' : 'en';
            const femaleVoice =
              voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix) && !malePattern.test(v.name)) ||
              voices.find((v) => femalePattern.test(v.name) && !malePattern.test(v.name)) ||
              voices.find((v) => v.lang.startsWith('en') && !malePattern.test(v.name)) ||
              voices.find((v) => !malePattern.test(v.name));
            const chosen = femaleVoice || voices[0];
            utterance.voice = chosen;
            if (!femalePattern.test(chosen.name) && options?.pitch === undefined) {
              utterance.pitch = 1.12;
            }
          }

          utterance.onend = () => {
            resolve({
              durationMs: estimatedDurationMs,
              spokenText: cleanText,
              voiceUsed: utterance.voice?.name || voiceName,
              synthesisMethod: 'web_speech_api',
            });
          };

          utterance.onerror = () => {
            resolve({
              durationMs: estimatedDurationMs,
              spokenText: cleanText,
              voiceUsed: voiceName,
              synthesisMethod: 'web_speech_api',
            });
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          resolve({
            durationMs: estimatedDurationMs,
            spokenText: cleanText,
            voiceUsed: voiceName,
            synthesisMethod: 'fallback_oscillator',
          });
        }
      });
    }

    return {
      durationMs: estimatedDurationMs,
      spokenText: cleanText,
      voiceUsed: voiceName,
      synthesisMethod: 'neural_audio_stream',
    };
  }
}
