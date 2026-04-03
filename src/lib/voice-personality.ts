export interface VoiceParams {
  pace: number;
  speaker: string;
  languageCode: string;
}

// Using Bulbul v3 compatible speakers
const VIBE_VOICE_PARAMS: Record<string, Omit<VoiceParams, "languageCode">> = {
  motivational: { pace: 1.1, speaker: "aditya" },
  educational: { pace: 0.95, speaker: "priya" },
  social_awareness: { pace: 1.0, speaker: "ritu" },
  calming: { pace: 0.85, speaker: "neha" },
  energetic: { pace: 1.2, speaker: "rahul" },
  conversational: { pace: 1.0, speaker: "priya" },
  inspirational: { pace: 1.05, speaker: "anand" },
  storytelling: { pace: 0.9, speaker: "shreya" },
};

const DEFAULT_PARAMS: Omit<VoiceParams, "languageCode"> = {
  pace: 1.0,
  speaker: "priya",
};

export function getVoiceParamsForVibe(
  vibe: string,
  languageCode: string = "gu-IN"
): VoiceParams {
  const params = VIBE_VOICE_PARAMS[vibe.toLowerCase()] || DEFAULT_PARAMS;
  return { ...params, languageCode };
}

export const VIBES = Object.keys(VIBE_VOICE_PARAMS);
