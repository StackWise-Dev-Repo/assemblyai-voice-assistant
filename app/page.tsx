"use client";

import Header from "@/components/Header";
import type { VoiceConfigs } from "@/components/HeaderConfigs";
import VoiceAssistantCard from "@/components/VoiceAssistantCard";
import { Suspense, useState } from "react";

export default function Home() {
  const [configs, setConfigs] = useState<VoiceConfigs>({
    pitch: "1.0x",
    freq: "24 kHz",
    delay: "3s",
  });

  function handleConfigChange<K extends keyof VoiceConfigs>(
    key: K,
    data: VoiceConfigs[K],
  ) {
    setConfigs((prev) => ({
      ...prev,
      [key]: data,
    }));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#FAFAFA]">
      <Header configs={configs} headerConfigsMain={handleConfigChange} />

      <main className="w-full max-w-6xl mx-auto px-6 py-6 flex flex-col gap-6">
        <section className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-[#FAFAFA]">
            Voice Assistant
          </h1>
          <p className="text-sm text-[#A1A1A1] max-w-xl">
            Configure voice settings in the header and trigger an interaction
            below.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-4">
          <Suspense fallback={<div>Loading...</div>}>
            <VoiceAssistantCard configs={configs} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
