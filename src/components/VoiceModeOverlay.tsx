import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, X, Square, RefreshCw } from 'lucide-react';
import type { IChatUIEngine } from '../core/contracts/layers.js';
import {
  AudioVoiceService,
  type ActiveAudioCapture,
  type GeminiVoiceName,
} from '../core/multimodal/AudioVoiceService.js';
import { BackNavigationManager } from '../core/navigation/BackNavigationManager.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface VoiceModeOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  chatEngine: IChatUIEngine;
  voiceName: GeminiVoiceName;
  onChangeVoice: (voice: GeminiVoiceName) => void;
}

type VoiceStage = 'ready' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'error';

const VOICE_OPTIONS: { id: GeminiVoiceName; label: string }[] = [
  { id: 'Kore', label: 'Kore · Female (Clear)' },
  { id: 'Zephyr', label: 'Zephyr · Female (Warm)' },
];

export const VoiceModeOverlay: React.FC<VoiceModeOverlayProps> = ({
  isOpen,
  onClose,
  chatEngine,
  voiceName,
  onChangeVoice,
}) => {
  const [stage, setStage] = useState<VoiceStage>('ready');
  const [audioLevel, setAudioLevel] = useState(0);
  const [handsFree, setHandsFree] = useState(true);
  const [userCaption, setUserCaption] = useState('');
  const [assistantCaption, setAssistantCaption] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const audioServiceRef = useRef(new AudioVoiceService());
  const captureRef = useRef<ActiveAudioCapture | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const handsFreeRef = useRef(handsFree);
  const voiceNameRef = useRef(voiceName);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);

  useEffect(() => {
    voiceNameRef.current = voiceName;
  }, [voiceName]);

  const stopAllActivity = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (captureRef.current) {
      captureRef.current.cancel();
      captureRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    audioServiceRef.current.stopSpeech();
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopAllActivity();
    };
  }, [stopAllActivity]);

  const startListening = useCallback(async () => {
    if (!mountedRef.current) return;
    stopAllActivity();
    setErrorMsg(null);
    setRecordSeconds(0);

    try {
      const capture = await audioServiceRef.current.startAudioCapture((level) => {
        if (mountedRef.current) setAudioLevel(level);
      });
      if (!mountedRef.current) {
        capture.cancel();
        return;
      }
      captureRef.current = capture;
      setStage('listening');
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      if (!mountedRef.current) return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not access microphone. Check browser permissions.'
      );
      setStage('error');
    }
  }, [stopAllActivity]);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      setUserCaption('');
      setAssistantCaption('');
      setErrorMsg(null);
      startListening();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      stopAllActivity();
      setStage('ready');
    }
  }, [isOpen, startListening, stopAllActivity]);

  const finishListeningAndRespond = useCallback(async () => {
    if (!captureRef.current) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const activeCapture = captureRef.current;
    captureRef.current = null;
    setAudioLevel(0);
    setStage('transcribing');

    try {
      const { blob, mimeType } = await activeCapture.stop();
      if (!mountedRef.current) return;

      const transcription = await audioServiceRef.current.transcribeAudio(blob, mimeType, 'auto');
      if (!mountedRef.current) return;

      const spokenText = transcription.transcript.trim();
      if (!spokenText) {
        setErrorMsg('No clear speech detected. Tap the orb and try speaking again.');
        setStage('ready');
        return;
      }

      setUserCaption(spokenText);
      setAssistantCaption('');
      setStage('thinking');

      const controller = new AbortController();
      abortControllerRef.current = controller;

      await chatEngine.postUserMessage(
        spokenText,
        undefined,
        undefined,
        controller.signal,
        { voiceMode: true }
      );

      if (!mountedRef.current || controller.signal.aborted) return;

      const history = chatEngine.getConversationHistory();
      const latestAssistant = [...history].reverse().find((m) => m.role === 'assistant');
      const replyText = latestAssistant?.content || '';

      if (!replyText || latestAssistant?.metadata?.isError) {
        setErrorMsg(replyText || 'Unable to generate a voice response right now.');
        setStage('error');
        return;
      }

      setAssistantCaption(replyText);
      setStage('speaking');

      await audioServiceRef.current.synthesizeSpeech(replyText, {
        voiceName: voiceNameRef.current,
      });

      if (!mountedRef.current) return;

      if (handsFreeRef.current) {
        startListening();
      } else {
        setStage('ready');
      }
    } catch (err: any) {
      if (!mountedRef.current) return;
      if (err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('cancel')) {
        setStage('ready');
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Voice conversation error.');
      setStage('error');
    }
  }, [chatEngine, startListening]);

  const handleOrbClick = () => {
    if (stage === 'listening') {
      finishListeningAndRespond();
      return;
    }
    if (stage === 'speaking') {
      // Interrupt AI speech and immediately start listening, just like ChatGPT Voice
      audioServiceRef.current.stopSpeech();
      startListening();
      return;
    }
    if (stage === 'thinking' || stage === 'transcribing') {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setStage('ready');
      return;
    }
    startListening();
  };

  useHistoryOverlay({
    id: 'preview:voice_mode',
    isOpen,
    tier: 'preview',
    label: 'M2 Voice Mode',
    onClose: () => {
      stopAllActivity();
      onClose();
    },
  });

  const handleRequestClose = () => {
    BackNavigationManager.getInstance().requestBack('preview:voice_mode');
  };

  if (!isOpen) return null;

  const orbScale =
    stage === 'listening'
      ? 1 + Math.min(0.28, audioLevel * 0.45)
      : stage === 'speaking'
      ? 1.08
      : 1;

  const stageLabel =
    stage === 'listening'
      ? `Listening (${recordSeconds}s) · Tap orb when done`
      : stage === 'transcribing'
      ? 'Understanding your speech...'
      : stage === 'thinking'
      ? 'Thinking...'
      : stage === 'speaking'
      ? 'Speaking · Tap orb to interrupt'
      : stage === 'error'
      ? 'Tap orb to try again'
      : 'Tap orb to speak';

  return (
    <div
      className="m2-voice-overlay fixed inset-0 z-50 bg-stone-950/95 text-stone-100 flex flex-col justify-between p-5 sm:p-8 backdrop-blur-md"
      role="dialog"
      aria-label="M2 Voice Mode"
    >
      {/* Top Controls */}
      <div className="flex items-center justify-between max-w-3xl w-full mx-auto gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Volume2 className="w-4 h-4 text-stone-300 shrink-0" />
          <label htmlFor="voice-persona-select" className="sr-only">
            Voice persona
          </label>
          <select
            id="voice-persona-select"
            value={voiceName}
            onChange={(e) => onChangeVoice(e.target.value as GeminiVoiceName)}
            className="bg-stone-900 border border-stone-700 text-stone-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-stone-400"
          >
            {VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHandsFree((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              handsFree
                ? 'bg-stone-100 text-stone-900 border-stone-100'
                : 'bg-stone-900 text-stone-300 border-stone-700 hover:bg-stone-800'
            }`}
          >
            {handsFree ? 'Auto-Listen: On' : 'Auto-Listen: Off'}
          </button>

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Exit Voice Mode"
            className="p-2.5 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 hover:text-white transition cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Central Reactive Voice Orb & Live Captions */}
      <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full mx-auto text-center space-y-8 py-6">
        <button
          type="button"
          onClick={handleOrbClick}
          aria-label={stageLabel}
          className="relative flex items-center justify-center cursor-pointer focus:outline-hidden group"
        >
          {/* Ambient ring */}
          <span
            className={`absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full transition-transform duration-150 ${
              stage === 'listening'
                ? 'bg-sky-500/20 border border-sky-400/40'
                : stage === 'speaking'
                ? 'bg-emerald-500/20 border border-emerald-400/40 animate-pulse'
                : stage === 'thinking' || stage === 'transcribing'
                ? 'bg-stone-500/20 border border-stone-400/30 animate-pulse'
                : 'bg-stone-800/60 border border-stone-700'
            }`}
            style={{ transform: `scale(${orbScale})` }}
          />
          {/* Core Orb */}
          <span
            className={`m2-voice-orb relative w-36 h-36 sm:w-44 sm:h-44 rounded-full flex items-center justify-center shadow-2xl transition-all duration-200 ${
              stage === 'listening'
                ? 'bg-gradient-to-br from-sky-400 to-blue-600 text-white'
                : stage === 'speaking'
                ? 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white'
                : stage === 'thinking' || stage === 'transcribing'
                ? 'bg-stone-800 text-stone-200 border border-stone-600'
                : stage === 'error'
                ? 'bg-rose-900/60 text-rose-200 border border-rose-500/60'
                : 'bg-stone-900 text-stone-100 border border-stone-700 group-hover:border-stone-500'
            }`}
            style={{ transform: `scale(${0.96 + (orbScale - 1) * 0.6})` }}
          >
            {stage === 'listening' ? (
              <Mic className="w-10 h-10" />
            ) : stage === 'speaking' ? (
              <Volume2 className="w-10 h-10" />
            ) : stage === 'thinking' || stage === 'transcribing' ? (
              <RefreshCw className="w-9 h-9 animate-spin" />
            ) : stage === 'error' ? (
              <MicOff className="w-9 h-9" />
            ) : (
              <Mic className="w-10 h-10" />
            )}
          </span>
        </button>

        <div className="space-y-3 w-full px-2">
          <p className="text-sm font-medium text-stone-300">{stageLabel}</p>

          {userCaption && (
            <p className="text-sm text-stone-400 max-w-xl mx-auto">
              You: &ldquo;{userCaption}&rdquo;
            </p>
          )}

          {assistantCaption && (
            <p className="text-base sm:text-lg text-stone-100 leading-relaxed max-w-xl mx-auto max-h-40 overflow-y-auto">
              {assistantCaption}
            </p>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-300 max-w-md mx-auto bg-rose-950/60 border border-rose-800/70 rounded-xl px-4 py-2.5">
              {errorMsg}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-center gap-4 max-w-3xl w-full mx-auto">
        {stage === 'listening' ? (
          <button
            type="button"
            onClick={finishListeningAndRespond}
            className="px-6 py-3 rounded-full bg-white text-stone-900 font-semibold text-sm hover:bg-stone-200 transition cursor-pointer min-h-[44px]"
          >
            Send Speech
          </button>
        ) : stage === 'speaking' || stage === 'thinking' || stage === 'transcribing' ? (
          <button
            type="button"
            onClick={() => {
              stopAllActivity();
              setStage('ready');
            }}
            className="px-5 py-3 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-100 font-medium text-sm border border-stone-700 transition cursor-pointer flex items-center gap-2 min-h-[44px]"
          >
            <Square className="w-3.5 h-3.5" />
            <span>Stop</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startListening}
            className="px-6 py-3 rounded-full bg-white text-stone-900 font-semibold text-sm hover:bg-stone-200 transition cursor-pointer flex items-center gap-2 min-h-[44px]"
          >
            <Mic className="w-4 h-4" />
            <span>Speak Now</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleRequestClose}
          className="px-5 py-3 rounded-full bg-stone-900 hover:bg-stone-800 text-stone-300 font-medium text-sm border border-stone-700 transition cursor-pointer min-h-[44px]"
        >
          Back to Chat
        </button>
      </div>
    </div>
  );
};
