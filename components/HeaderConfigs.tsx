"use client";

import { SlidersHorizontal, AudioWaveform, Clock } from "lucide-react";

export type ProcessDelayOption = "button" | "3s" | "5s";

export interface VoiceConfigs {
  pitch: string;
  freq: string;
  delay: ProcessDelayOption;
}

export const PITCH_OPTIONS = [
  "0.8x",
  "0.9x",
  "1.0x",
  "1.1x",
  "1.2x",
  "1.5x",
] as const;

export const FREQUENCY_OPTIONS = [
  "16 kHz",
  "24 kHz",
  "44.1 kHz",
  "48 kHz",
] as const;

export const DELAY_OPTIONS: { value: ProcessDelayOption; label: string }[] = [
  { value: "button", label: "Button" },
  { value: "3s", label: "3s" },
  { value: "5s", label: "5s" },
];

interface HeaderConfigsProps {
  configs: VoiceConfigs;
  headerConfigs: <K extends keyof VoiceConfigs>(
    key: K,
    data: VoiceConfigs[K],
  ) => void | Promise<void>;
}

export default function HeaderConfigs({
  configs,
  headerConfigs,
}: HeaderConfigsProps) {
  function handlePitchChange(nextPitch: string) {
    console.log("Voice pitch changed:", nextPitch);
    void headerConfigs("pitch", nextPitch);
  }

  function handleFrequencyChange(nextFrequency: string) {
    console.log("Voice frequency changed:", nextFrequency);
    void headerConfigs("freq", nextFrequency);
  }

  function handleDelayChange(nextDelay: ProcessDelayOption) {
    console.log("Delay to process changed:", nextDelay);
    void headerConfigs("delay", nextDelay);
  }

  return (
    <div
      className="flex flex-wrap items-center gap-3"
      aria-label="Voice assistant configuration"
    >
      {/* Voice Pitch */}
      <label className="inline-flex items-center gap-2 rounded-xl border border-white/8 bg-[#101012] px-3 py-1.5 text-sm transition-colors duration-150 ease-out hover:bg-[#16161A]">
        <SlidersHorizontal
          size={18}
          strokeWidth={1.5}
          className="text-[#A1A1A1] shrink-0"
          aria-hidden="true"
        />
        <span className="text-[#A1A1A1]">Pitch</span>
        <select
          aria-label="Voice pitch"
          value={configs.pitch}
          onChange={(e) => handlePitchChange(e.target.value)}
          className="bg-transparent text-[#FAFAFA] tabular-nums font-medium focus:outline-none cursor-pointer"
        >
          {PITCH_OPTIONS.map((opt) => (
            <option
              key={opt}
              value={opt}
              className="bg-[#101012] text-[#FAFAFA]"
            >
              {opt}
            </option>
          ))}
        </select>
      </label>

      {/* Voice Frequency */}
      <label className="inline-flex items-center gap-2 rounded-xl border border-white/8 bg-[#101012] px-3 py-1.5 text-sm transition-colors duration-150 ease-out hover:bg-[#16161A]">
        <AudioWaveform
          size={18}
          strokeWidth={1.5}
          className="text-[#A1A1A1] shrink-0"
          aria-hidden="true"
        />
        <span className="text-[#A1A1A1]">Freq</span>
        <select
          aria-label="Voice frequency"
          value={configs.freq}
          onChange={(e) => handleFrequencyChange(e.target.value)}
          className="bg-transparent text-[#FAFAFA] tabular-nums font-medium focus:outline-none cursor-pointer"
        >
          {FREQUENCY_OPTIONS.map((opt) => (
            <option
              key={opt}
              value={opt}
              className="bg-[#101012] text-[#FAFAFA]"
            >
              {opt}
            </option>
          ))}
        </select>
      </label>

      {/* Delay to process */}
      <div className="inline-flex items-center gap-2 rounded-full border border-white/8 bg-[#101012] p-1">
        <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1 text-sm text-[#A1A1A1]">
          <Clock
            size={18}
            strokeWidth={1.5}
            className="text-[#A1A1A1] shrink-0"
            aria-hidden="true"
          />
          <span>Process</span>
        </span>
        <div
          className="flex items-center gap-0.5"
          role="group"
          aria-label="Delay to process"
        >
          {DELAY_OPTIONS.map((opt) => {
            const isActive = configs.delay === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleDelayChange(opt.value)}
                aria-pressed={isActive}
                className={`rounded-full px-3 py-1 text-sm tabular-nums transition-all duration-150 ease-out cursor-pointer ${
                  isActive
                    ? "bg-[#FAFAFA] text-[#09090B] font-medium"
                    : "text-[#A1A1A1] hover:text-[#FAFAFA] hover:bg-[#16161A]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
