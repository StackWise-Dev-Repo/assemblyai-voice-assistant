# Stack Assistant

A minimal voice assistant web application built with **Next.js (App Router)**, **Tailwind CSS**, the **Web Audio API**, and **AssemblyAI** speech-to-text, LLM gateway, and text-to-speech endpoints.

> [!CAUTION]
> **Educational Purpose Only — Not Production Code**
>
> This repository is provided **strictly for educational and demonstration purposes** and is **not intended for production use**. If you choose to use or deploy any part of this code in a production environment, **you do so entirely at your own risk**.
>
> **No Security Support or Warranty:** This software is provided _"as is"_, without warranty of any kind, express or implied. The authors and maintainers **do not support or assume responsibility for any security threats, vulnerabilities, data breaches, API misuse, or damages** resulting from the use of this codebase.

---

## Features

- **Header Configuration Controls** ([`components/HeaderConfigs.tsx`](components/HeaderConfigs.tsx))
  - **Pitch (`0.8x` – `1.5x`)**: Adjusts assistant speech playback pitch via Web Audio `AudioBufferSourceNode.playbackRate` (with `HTMLAudioElement` fallback) and modulates visualizer motion.
  - **Frequency (`16 kHz` – `48 kHz`)**: Configures target `sampleRate` for `getUserMedia` microphone capture and Web Audio `AudioContext` playback, and scales visualizer wave density.
  - **Process Delay (`Button`, `3s`, `5s`)**: Choose manual stop via button or automatic stop-and-process after `3s` or `5s` of silence using DC-centered time-domain RMS detection with an adaptive ambient noise floor.
- **Voice Assistant Card & Visualizer** ([`components/VoiceAssistantCard.tsx`](components/VoiceAssistantCard.tsx))
  - Displays live assistant states: `idle`, `listening`, `thinking`, and `speaking`.
  - Real-time `<canvas>` wave/ribbon visualizer reacting to microphone input and assistant playback audio levels.
- **Backend Voice Pipeline** ([`app/api/talk/route.ts`](app/api/talk/route.ts))
  - Accepts recorded audio via `POST /api/talk`, transcribes speech with AssemblyAI, generates a short response via the AssemblyAI LLM Gateway, and returns synthesized WAV speech as base64 audio.

---

## Project Structure

```text
app/
├── api/talk/route.ts        # Speech-to-text -> LLM -> Text-to-speech API route
├── globals.css              # Matte dark theme tokens & Tailwind CSS v4 setup
├── layout.tsx               # Root layout with Geist fonts
└── page.tsx                 # Main page holding header config state & workspace
components/
├── Header.tsx               # App header ("Stack assistant") + voice bars logo
├── HeaderConfigs.tsx        # Pitch, frequency, and process delay controls
└── VoiceAssistantCard.tsx   # Audio capture, silence detection, visualizer & playback
```

---

## Getting Started

### 1. Prerequisites

- **Node.js** `20.9+`
- An **AssemblyAI API key**

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Variables

Create a `.env` file in the project root (see [`.env.ecample`](.env.ecample) for reference):

```env
ASSEMBLYAI_API_KEY=your-assembly-api-key
```

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser and allow microphone permissions when prompted.

### Available Scripts

| Command         | Description                          |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the Next.js development server |
| `npm run build` | Build the production bundle          |
| `npm run start` | Start the production server          |
| `npm run lint`  | Run ESLint                           |

---

## Legal, Privacy & Security Notice

- **Not Production-Ready:** Certain patterns in this demo (such as storing conversation history in an in-memory array in [`app/api/talk/route.ts`](app/api/talk/route.ts), lacking authentication, rate limiting, request size validation, and user isolation) are intentionally simplified for learning and are unsafe for multi-user or public production deployments.
- **No Liability:** Under no circumstances shall the authors or contributors be held liable for any direct, indirect, incidental, special, or consequential damages, security incidents, or unexpected API charges arising out of the use or inability to use this repository.
- **Third-Party Services & Compliance:** Usage of AssemblyAI endpoints is subject to AssemblyAI's Terms of Service and pricing. You are solely responsible for securing your API keys, obtaining user consent for microphone recording, and complying with all applicable privacy and data protection laws in your jurisdiction.
