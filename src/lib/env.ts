export function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] || fallback;
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export function getOptionalEnv(key: string): string | undefined {
  return process.env[key] || undefined;
}

export const env = {
  get ELEVENLABS_API_KEY() { return getEnv("ELEVENLABS_API_KEY"); },
  get HEYGEN_API_KEY() { return getEnv("HEYGEN_API_KEY"); },
  get GROQ_API_KEY() { return getEnv("GROQ_API_KEY"); },
  get SARVAM_API_KEY() { return getEnv("SARVAM_API_KEY"); },
  get REPLICATE_API_TOKEN() { return getEnv("REPLICATE_API_TOKEN"); },
  get DATABASE_URL() { return getEnv("DATABASE_URL", "file:./dev.db"); },
  get STORAGE_PATH() { return getEnv("STORAGE_PATH", "./storage"); },
};
