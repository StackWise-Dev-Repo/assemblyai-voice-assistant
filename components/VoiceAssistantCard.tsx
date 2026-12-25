"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Mic, Square } from "lucide-react";
import type { VoiceConfigs } from "@/components/HeaderConfigs";

export type AssistantStatus = "idle" | "listening" | "thinking" | "speaking";

interface VoiceAssistantCardProps {
  status?: AssistantStatus;
  voiceLevel?: number;
  configs?: VoiceConfigs;
}

const SILENCE_RMS_THRESHOLD = 0.02;

const STATUS_META: Record<
  AssistantStatus,
  { label: string; dotClass: string; helperText: string }
> = {
  idle: {
    label: "Idle",
    dotClass: "bg-[#A1A1A1]",
    helperText: "Ready — click the button to speak.",
  },
  listening: {
    label: "Listening",
    dotClass: "bg-[#4ADE80]",
    helperText: "Listening for voice input.",
  },
  thinking: {
    label: "Thinking",
    dotClass: "bg-[#C4B5FD]",
    helperText: "Processing your request.",
  },
  speaking: {
    label: "Speaking",
    dotClass: "bg-[#FAFAFA]",
    helperText: "Playing assistant response.",
  },
};

function parsePitch(pitch?: string): number {
  const value = parseFloat(pitch ?? "1.0");
  return Number.isFinite(value) && value > 0 ? value : 1.0;
}

function parseFrequencyHz(freq?: string): number {
  const num = parseFloat(freq ?? "24");
  if (!Number.isFinite(num) || num <= 0) return 24000;
  return freq?.toLowerCase().includes("khz")
    ? Math.round(num * 1000)
    : Math.round(num);
}

function parseDelayMs(delay?: string): number | null {
  if (!delay || delay === "button") return null;
  const seconds = parseFloat(delay);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function getTimeDomainRms(
  analyser: AnalyserNode,
  timeData: Uint8Array<ArrayBuffer>,
): number {
  analyser.getByteTimeDomainData(timeData);
  let sum = 0;
  for (let i = 0; i < timeData.length; i++) {
    sum += timeData[i];
  }
  const mean = sum / timeData.length;
  let sqSum = 0;
  for (let i = 0; i < timeData.length; i++) {
    const centered = (timeData[i] - mean) / 128;
    sqSum += centered * centered;
  }
  return Math.sqrt(sqSum / timeData.length);
}

function VoiceRibbonVisualizer({
  status,
  voiceLevel = 0,
  levelRef,
  pitch = 1.0,
  frequencyHz = 24000,
}: {
  status: AssistantStatus;
  voiceLevel?: number;
  levelRef?: RefObject<number>;
  pitch?: number;
  frequencyHz?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ status, voiceLevel, pitch, frequencyHz });

  useEffect(() => {
    propsRef.current = { status, voiceLevel, pitch, frequencyHz };
  }, [status, voiceLevel, pitch, frequencyHz]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animationFrameId = 0;
    let phase = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const draw = () => {
      const parent = canvas.parentElement;
      const width = parent ? parent.clientWidth : canvas.width;
      const height = parent ? parent.clientHeight : canvas.height;
      const midY = height / 2;

      const {
        status: currentStatus,
        voiceLevel: propLevel,
        pitch: currentPitch,
        frequencyHz: currentFreqHz,
      } = propsRef.current;

      ctx.clearRect(0, 0, width, height);

      const liveLevel = levelRef?.current ?? 0;
      const clampedLevel = Math.max(0, Math.min(1, Math.max(propLevel, liveLevel)));

      // Subtle harmonic modulation from configured pitch and frequency
      const pitchFactor = Math.max(0.75, Math.min(1.6, currentPitch));
      const freqDensity = 0.85 + (currentFreqHz / 48000) * 0.45;

      let baseAmp = 4;
      let speed = 0.015 * pitchFactor;
      let primaryStart = "#A1A1A1";
      let primaryEnd = "#C4B5FD";

      if (currentStatus === "listening") {
        baseAmp = 14 + clampedLevel * 44;
        speed = 0.045 * pitchFactor;
        primaryStart = "#4ADE80";
        primaryEnd = "#C4B5FD";
      } else if (currentStatus === "thinking") {
        baseAmp = 12;
        speed = 0.035 * pitchFactor;
        primaryStart = "#C4B5FD";
        primaryEnd = "#FAFAFA";
      } else if (currentStatus === "speaking") {
        baseAmp = 20 + clampedLevel * 40;
        speed = 0.055 * pitchFactor;
        primaryStart = "#C4B5FD";
        primaryEnd = "#FAFAFA";
      } else {
        baseAmp = 5 + clampedLevel * 24;
        speed = 0.014 * pitchFactor;
      }

      if (!prefersReducedMotion) phase += speed;

      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, "rgba(196, 181, 253, 0.12)");
      gradient.addColorStop(0.25, primaryStart);
      gradient.addColorStop(0.75, primaryEnd);
      gradient.addColorStop(1, "rgba(196, 181, 253, 0.12)");

      const strands = [
        { ampScale: 1.0, freq: 2.1 * freqDensity, phaseOffset: 0, alpha: 0.95, lineWidth: 2 },
        {
          ampScale: 0.65,
          freq: 3.1 * freqDensity,
          phaseOffset: 1.1,
          alpha: 0.45,
          lineWidth: 1.5,
        },
        {
          ampScale: 0.4,
          freq: 1.5 * freqDensity,
          phaseOffset: 2.2,
          alpha: 0.25,
          lineWidth: 1.25,
        },
      ];

      for (const strand of strands) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const normX = x / Math.max(width, 1);
          const envelope = Math.sin(normX * Math.PI);
          const wave =
            Math.sin(
              normX * Math.PI * strand.freq * 2 + phase + strand.phaseOffset,
            ) * Math.cos(normX * Math.PI * 1.3 - phase * 0.6);
          const y = midY + wave * baseAmp * strand.ampScale * envelope;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.globalAlpha = strand.alpha;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = strand.lineWidth;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      if (!prefersReducedMotion)
        animationFrameId = window.requestAnimationFrame(draw);
    };

    draw();

    return () => {
      observer.disconnect();
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [levelRef]);

  return (
    <div className="relative h-44 w-full rounded-xl border border-white/8 bg-[#09090B] overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Voice ribbon visualizer"
      />
    </div>
  );
}

export default function VoiceAssistantCard({
  status: propStatus,
  voiceLevel = 0,
  configs,
}: VoiceAssistantCardProps) {
  const [status, setStatus] = useState<AssistantStatus>(propStatus ?? "idle");

  const levelRef = useRef<number>(voiceLevel);
  const statusRef = useRef<AssistantStatus>(status);
  const configsRef = useRef<VoiceConfigs | undefined>(configs);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const captureContextRef = useRef<AudioContext | null>(null);
  const captureRafRef = useRef<number | null>(null);
  const lastSoundTimeRef = useRef<number>(0);

  const playbackContextRef = useRef<AudioContext | null>(null);
  const playbackSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackRafRef = useRef<number | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    configsRef.current = configs;

    // Live-update pitch if response audio is currently playing
    const nextPitch = parsePitch(configs?.pitch);
    if (playbackSourceRef.current) {
      playbackSourceRef.current.playbackRate.value = nextPitch;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.preservesPitch = false;
      fallbackAudioRef.current.playbackRate = nextPitch;
    }
  }, [configs]);

  function stopAudioCapture() {
    if (captureRafRef.current !== null) {
      cancelAnimationFrame(captureRafRef.current);
      captureRafRef.current = null;
    }
    if (captureContextRef.current) {
      void captureContextRef.current.close();
      captureContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    levelRef.current = 0;
  }

  function stopPlayback() {
    if (playbackRafRef.current !== null) {
      cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = null;
    }
    if (playbackSourceRef.current) {
      playbackSourceRef.current.onended = null;
      try {
        playbackSourceRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      playbackSourceRef.current.disconnect();
      playbackSourceRef.current = null;
    }
    if (playbackContextRef.current) {
      void playbackContextRef.current.close();
      playbackContextRef.current = null;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.pause();
      fallbackAudioRef.current.onended = null;
      fallbackAudioRef.current = null;
    }
    levelRef.current = 0;
  }

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
      }
      stopAudioCapture();
      stopPlayback();
    };
  }, []);

  async function playSpeechResponse(base64Speech: string) {
    stopPlayback();

    const pitchMultiplier = parsePitch(configsRef.current?.pitch);
    const targetSampleRate = parseFrequencyHz(configsRef.current?.freq);

    try {
      let playbackContext: AudioContext;
      try {
        playbackContext = new window.AudioContext({
          sampleRate: targetSampleRate,
        });
      } catch {
        playbackContext = new window.AudioContext();
      }
      playbackContextRef.current = playbackContext;

      if (playbackContext.state === "suspended") {
        await playbackContext.resume();
      }

      const audioBuffer = await playbackContext.decodeAudioData(
        base64ToArrayBuffer(base64Speech),
      );

      const source = playbackContext.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = pitchMultiplier;

      const analyser = playbackContext.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.8;

      source.connect(analyser);
      analyser.connect(playbackContext.destination);

      const timeData = new Uint8Array(analyser.fftSize);
      const trackPlaybackLevel = () => {
        if (statusRef.current !== "speaking") return;
        const rms = getTimeDomainRms(analyser, timeData);
        levelRef.current = Math.min(1, rms * 6);
        playbackRafRef.current = requestAnimationFrame(trackPlaybackLevel);
      };

      playbackSourceRef.current = source;
      setStatus("speaking");
      statusRef.current = "speaking";

      source.onended = () => {
        stopPlayback();
        setStatus("idle");
      };

      source.start(0);
      trackPlaybackLevel();
    } catch {
      // Fallback to HTMLAudioElement if decodeAudioData fails
      const audio = new Audio(`data:audio/wav;base64,${base64Speech}`);
      audio.preservesPitch = false;
      audio.playbackRate = pitchMultiplier;
      fallbackAudioRef.current = audio;

      setStatus("speaking");
      statusRef.current = "speaking";

      audio.onended = () => {
        stopPlayback();
        setStatus("idle");
      };

      try {
        await audio.play();
      } catch {
        stopPlayback();
        setStatus("idle");
      }
    }
  }

  async function sendToEndpoint(blob: Blob) {
    setStatus("thinking");
    try {
      const formData = new FormData();
      formData.append("audio", blob, "voice.webm");
      formData.append("pitch", String(parsePitch(configsRef.current?.pitch)));
      formData.append(
        "frequency",
        String(parseFrequencyHz(configsRef.current?.freq)),
      );
      formData.append("delay", configsRef.current?.delay ?? "button");

      const res = await fetch("/api/talk", { method: "POST", body: formData });
      if (!res.ok) {
        console.error("/api/talk request failed:", res.status, await res.text());
        setStatus("idle");
        return;
      }

      const data = (await res.json()) as {
        speech?: string;
        answer?: string;
      };

      if (data?.speech) {
        await playSpeechResponse(data.speech);
      } else {
        setStatus("idle");
      }
    } catch (error) {
      console.error("Failed to process voice request:", error);
      setStatus("idle");
    }
  }

  async function handleSpeakClick() {
    if (status === "thinking") return;

    if (status === "speaking") {
      stopPlayback();
      setStatus("idle");
      return;
    }

    if (status === "listening") {
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
      return;
    }

    const targetSampleRate = parseFrequencyHz(configsRef.current?.freq);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: targetSampleRate,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }
    streamRef.current = stream;

    let audioContext: AudioContext;
    try {
      audioContext = new window.AudioContext({ sampleRate: targetSampleRate });
    } catch {
      audioContext = new window.AudioContext();
    }
    captureContextRef.current = audioContext;

    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    source.connect(analyser);

    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;
    chunksRef.current = [];
    lastSoundTimeRef.current = Date.now();

    const timeData = new Uint8Array(analyser.fftSize);

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      stopAudioCapture();
      const blob = new Blob(chunksRef.current, {
        type: recorder.mimeType || "audio/webm",
      });
      if (blob.size > 0) {
        void sendToEndpoint(blob);
      } else {
        setStatus("idle");
      }
    };

    let noiseFloorRms = 0.01;

    const monitorAudio = () => {
      if (statusRef.current !== "listening") return;

      const rms = getTimeDomainRms(analyser, timeData);
      levelRef.current = Math.min(1, rms * 6);

      // Adapt noise floor slowly only for low-level ambient noise (< 0.045)
      if (rms < noiseFloorRms) {
        noiseFloorRms = noiseFloorRms * 0.85 + rms * 0.15;
      } else if (rms < 0.045) {
        noiseFloorRms = noiseFloorRms * 0.98 + rms * 0.02;
      }
      const speechThreshold = Math.min(
        0.07,
        Math.max(SILENCE_RMS_THRESHOLD, noiseFloorRms * 2.0),
      );

      const silenceDurationMs = parseDelayMs(configsRef.current?.delay);
      if (silenceDurationMs !== null) {
        if (rms > speechThreshold) {
          lastSoundTimeRef.current = Date.now();
        } else if (Date.now() - lastSoundTimeRef.current >= silenceDurationMs) {
          console.log(
            `Silence detected for ${silenceDurationMs / 1000}s — stopping and processing.`,
          );
          if (recorderRef.current?.state === "recording") {
            recorderRef.current.stop();
          }
          return;
        }
      }

      captureRafRef.current = requestAnimationFrame(monitorAudio);
    };

    setStatus("listening");
    statusRef.current = "listening";
    recorder.start(250);
    monitorAudio();
  }

  const pitchValue = parsePitch(configs?.pitch);
  const frequencyHz = parseFrequencyHz(configs?.freq);
  const delayMs = parseDelayMs(configs?.delay);
  const currentMeta = STATUS_META[status];

  const idleHelperText =
    delayMs === null
      ? "Ready — press button to speak and stop manually."
      : `Ready — auto-processes after ${delayMs / 1000}s of silence.`;

  const buttonLabel =
    status === "listening"
      ? "Stop"
      : status === "speaking"
        ? "Stop audio"
        : status === "thinking"
          ? "Thinking..."
          : "Click to speak";

  return (
    <section
      aria-label="Voice assistant workspace"
      className="rounded-2xl border border-white/8 bg-[#101012] transition-colors duration-150 ease-out hover:bg-[#16161A]"
    >
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-[#09090B] px-3 py-1 text-sm text-[#FAFAFA]">
            <span
              className={`h-2 w-2 rounded-full ${currentMeta.dotClass}`}
              aria-hidden="true"
            />
            <span>{currentMeta.label}</span>
          </div>
        </div>

        <VoiceRibbonVisualizer
          status={status}
          voiceLevel={voiceLevel}
          levelRef={levelRef}
          pitch={pitchValue}
          frequencyHz={frequencyHz}
        />
      </div>

      <div className="border-t border-white/8 px-6 py-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#A1A1A1]">
          {status === "idle" ? idleHelperText : currentMeta.helperText}
        </p>

        <button
          type="button"
          disabled={status === "thinking"}
          onClick={() => void handleSpeakClick()}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FAFAFA] px-5 py-2.5 text-sm font-medium text-[#09090B] transition-transform duration-150 ease-out hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer self-end sm:self-auto"
        >
          {status === "listening" || status === "speaking" ? (
            <Square size={18} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Mic size={18} strokeWidth={1.5} aria-hidden="true" />
          )}
          <span>{buttonLabel}</span>
        </button>
      </div>
    </section>
  );
}
