import { env } from "./env";

const BASE_URL = "https://api.elevenlabs.io/v1";

function headers() {
  return {
    "xi-api-key": env.ELEVENLABS_API_KEY,
  };
}

export async function cloneVoice(params: {
  name: string;
  description?: string;
  audioFiles: { buffer: Buffer; filename: string }[];
}): Promise<{ voiceId: string }> {
  const formData = new FormData();
  formData.append("name", params.name);
  if (params.description) {
    formData.append("description", params.description);
  }

  for (const file of params.audioFiles) {
    const blob = new Blob([new Uint8Array(file.buffer)], { type: "audio/mpeg" });
    formData.append("files", blob, file.filename);
  }

  const response = await fetch(`${BASE_URL}/voices/add`, {
    method: "POST",
    headers: headers(),
    body: formData,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs clone failed: ${error}`);
  }

  const data = await response.json();
  return { voiceId: data.voice_id };
}

export async function generateTTS(params: {
  text: string;
  voiceId: string;
  stability?: number;
  similarityBoost?: number;
  style?: number;
  speakerBoost?: boolean;
}): Promise<Buffer> {
  const response = await fetch(
    `${BASE_URL}/text-to-speech/${params.voiceId}`,
    {
      method: "POST",
      headers: {
        ...headers(),
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: params.text,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: params.stability ?? 0.5,
          similarity_boost: params.similarityBoost ?? 0.85,
          style: params.style ?? 0.2,
          use_speaker_boost: params.speakerBoost ?? true,
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs TTS failed: ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export async function listVoices(): Promise<
  { voice_id: string; name: string; category: string }[]
> {
  const response = await fetch(`${BASE_URL}/voices`, {
    headers: headers(),
  });

  if (!response.ok) {
    throw new Error("Failed to list voices");
  }

  const data = await response.json();
  return data.voices || [];
}

export async function deleteVoice(voiceId: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/voices/${voiceId}`, {
    method: "DELETE",
    headers: headers(),
  });

  if (!response.ok) {
    throw new Error("Failed to delete voice");
  }
}

/**
 * Speech-to-Speech: Takes input audio and converts it to the target cloned voice.
 * This preserves the pronunciation/language of the input while applying the voice characteristics.
 */
export async function speechToSpeech(params: {
  voiceId: string;
  audioBuffer: Buffer;
  stability?: number;
  similarityBoost?: number;
  style?: number;
}): Promise<Buffer> {
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(params.audioBuffer)], {
    type: "audio/wav",
  });
  formData.append("audio", blob, "input.wav");
  formData.append("model_id", "eleven_multilingual_sts_v2");
  formData.append(
    "voice_settings",
    JSON.stringify({
      stability: params.stability ?? 0.5,
      similarity_boost: params.similarityBoost ?? 0.85,
      style: params.style ?? 0.2,
      use_speaker_boost: true,
    })
  );

  const response = await fetch(
    `${BASE_URL}/speech-to-speech/${params.voiceId}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": env.ELEVENLABS_API_KEY,
        Accept: "audio/mpeg",
      },
      body: formData,
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs STS failed: ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
