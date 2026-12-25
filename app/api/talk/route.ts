import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.ASSEMBLYAI_API_KEY;
const MODEL = "qwen3.5-4b-32k-fast";

type Role = "user" | "system";

type Message = {
  role: Role;
  content: string;
};

const messages: Message[] = [
  {
    role: "system",
    content:
      "You are a hepful assistant providing information about the latest technology. keep your answer short.",
  },
];

export async function POST(req: NextRequest) {
  const body = await req.formData();
  const audio = body.get("audio") as Blob | null;

  if (!(audio instanceof File)) {
    return NextResponse.json({ error: "Missing audio file" }, { status: 400 });
  }

  const formData = new FormData();
  const type = audio.type.split(";")[0] as string;
  formData.append("audio", new Blob([await audio.arrayBuffer()], { type }));

  // SPEECH TO TEXT SETUP
  const speechToTextResponse = await fetch(
    "https://sync.assemblyai.com/transcribe",
    {
      method: "POST",
      headers: {
        Authorization: API_KEY!,
        "X-AAI-Model": "universal-3-6-pro",
      },
      body: formData,
    },
  );

  if (!speechToTextResponse.ok)
    throw new Error("SPEECH_TO_TEXT: " + speechToTextResponse.statusText);
  const textResponse = await speechToTextResponse.json();
  const finalText = textResponse.text.trim();

  // TEXT RESPONSES FROM AI
  const textAiResponse = await fetch(
    "https://llm-gateway.assemblyai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        messages: [...messages, { role: "user", content: finalText }],
      }),
    },
  );

  if (!textAiResponse.ok)
    throw new Error("LLM_GATEWAY_ERROR: " + textAiResponse.statusText);
  const textResult = await textAiResponse.json();
  const aiMessage = textResult.choices[0].message.content;
  messages.push({
    role: "user",
    content: aiMessage,
  });

  // CONVERT TEXT TO VOICE VIA
  const textToSpeechResponse = await fetch(
    "https://tts.us.assemblyai.com/v1/speech",
    {
      method: "POST",
      headers: {
        Authorization: API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model_id: "assemblyai-tts-1-1",
        voice_id: "aai-montgomery",
        text: aiMessage,
        container: "wav",
        stream: false,
      }),
    },
  );

  if (!textToSpeechResponse.ok)
    throw new Error(`TEXT_TO_SPEECH: (${textToSpeechResponse.status})`);

  return Response.json({
    speech: Buffer.from(await textToSpeechResponse.arrayBuffer()).toString(
      "base64",
    ),
    answer: aiMessage,
    question: finalText,
  });
}
