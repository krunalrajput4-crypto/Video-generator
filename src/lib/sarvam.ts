/**
 * Sarvam AI — Bulbul v3 TTS Service
 * Extracted from ai-therapist-enhanced/src/services/sarvam.ts
 * Adapted for Node.js / Next.js
 * Handles 500 char limit by chunking long text
 */

import { env } from "./env";

const SARVAM_API = "https://api.sarvam.ai/text-to-speech";
const MODEL = "bulbul:v3";
const MAX_CHARS = 480; // Leave some margin below 500

export interface SarvamTTSOptions {
  languageCode?: string;
  speaker?: string;
  pace?: number;
  enablePreprocessing?: boolean;
}

export const SARVAM_LANGUAGES: Record<string, string> = {
  "gu-IN": "Gujarati",
  "hi-IN": "Hindi",
  "en-IN": "English (India)",
  "bn-IN": "Bengali",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "mr-IN": "Marathi",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
};

export const SARVAM_SPEAKERS = [
  "priya", "ritu", "aditya", "ashutosh", "neha", "rahul",
  "pooja", "rohan", "simran", "kavya", "amit", "dev",
  "ishita", "shreya", "anand", "tanya", "sunny", "shruti",
];

/**
 * Split text into chunks that fit within Sarvam's 500 char limit.
 * Splits on sentence boundaries (।, ., !, ?) to keep natural speech.
 */
function splitTextIntoChunks(text: string): string[] {
  if (text.length <= MAX_CHARS) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= MAX_CHARS) {
      chunks.push(remaining.trim());
      break;
    }

    // Find the best split point within MAX_CHARS
    let splitAt = -1;
    const delimiters = ["।", ".", "!", "?", ",", " "];

    for (const delim of delimiters) {
      const idx = remaining.lastIndexOf(delim, MAX_CHARS);
      if (idx > 0) {
        splitAt = idx + 1;
        break;
      }
    }

    // If no good split point, force split at MAX_CHARS
    if (splitAt <= 0) splitAt = MAX_CHARS;

    chunks.push(remaining.substring(0, splitAt).trim());
    remaining = remaining.substring(splitAt).trim();
  }

  return chunks.filter((c) => c.length > 0);
}

/**
 * Generate speech for a single chunk (must be <= 500 chars)
 */
async function generateChunk(
  text: string,
  options: SarvamTTSOptions
): Promise<Buffer> {
  const {
    languageCode = "gu-IN",
    speaker = "priya",
    pace = 1.0,
    enablePreprocessing = true,
  } = options;

  const res = await fetch(SARVAM_API, {
    method: "POST",
    headers: {
      "api-subscription-key": env.SARVAM_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: [text],
      target_language_code: languageCode,
      speaker,
      model: MODEL,
      pace,
      speech_sample_rate: 48000,
      enable_preprocessing: enablePreprocessing,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Sarvam TTS failed (${res.status}): ${err}`);
  }

  const data = (await res.json()) as { audios: string[] };
  const base64Wav = data.audios?.[0];
  if (!base64Wav) throw new Error("Sarvam TTS returned no audio");

  return Buffer.from(base64Wav, "base64");
}

/**
 * Generate speech using Sarvam AI Bulbul v3.
 * Automatically splits long text into chunks and concatenates WAV audio.
 */
export async function generateSpeechSarvam(
  text: string,
  options: SarvamTTSOptions = {}
): Promise<Buffer> {
  const chunks = splitTextIntoChunks(text);

  if (chunks.length === 1) {
    return generateChunk(chunks[0], options);
  }

  // Generate all chunks
  const audioBuffers: Buffer[] = [];
  for (const chunk of chunks) {
    const buf = await generateChunk(chunk, options);
    audioBuffers.push(buf);
  }

  // Concatenate WAV files: use first file's header, append raw PCM data from rest
  // WAV format: 44-byte header + raw PCM data
  const WAV_HEADER_SIZE = 44;
  let totalPcmSize = 0;

  for (const buf of audioBuffers) {
    totalPcmSize += buf.length - WAV_HEADER_SIZE;
  }

  // Create new WAV with combined size
  const header = Buffer.from(audioBuffers[0].subarray(0, WAV_HEADER_SIZE));

  // Update data size in header (bytes 40-43) and file size (bytes 4-7)
  header.writeUInt32LE(totalPcmSize, 40);
  header.writeUInt32LE(totalPcmSize + 36, 4);

  const pcmChunks = audioBuffers.map((buf) =>
    Buffer.from(buf.subarray(WAV_HEADER_SIZE))
  );

  return Buffer.concat([header, ...pcmChunks]);
}
