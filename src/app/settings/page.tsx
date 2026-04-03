"use client";

import { useState } from "react";
import { Settings, Key, Save, CheckCircle2, ExternalLink } from "lucide-react";

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-3xl font-bold mb-2">Settings</h1>
      <p className="text-foreground/60 mb-8">
        Configure your API keys and preferences
      </p>

      {/* API Keys */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
          <Key className="w-5 h-5 text-primary-light" />
          API Keys
        </h2>
        <p className="text-sm text-foreground/40 mb-6">
          API keys are stored in your .env file on the server. Update them there
          and restart the server.
        </p>

        <div className="space-y-4">
          {[
            {
              label: "ElevenLabs",
              key: "ELEVENLABS_API_KEY",
              url: "https://elevenlabs.io",
              description: "Voice cloning and text-to-speech",
            },
            {
              label: "HeyGen",
              key: "HEYGEN_API_KEY",
              url: "https://heygen.com",
              description: "Avatar creation and video generation",
            },
            {
              label: "Groq",
              key: "GROQ_API_KEY",
              url: "https://console.groq.com",
              description: "AI script generation (Llama 3.3)",
            },
          ].map((api) => (
            <div
              key={api.key}
              className="flex items-center gap-4 p-4 bg-surface-light rounded-lg"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-sm">{api.label}</h3>
                  <a
                    href={api.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-light hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-foreground/40">{api.description}</p>
                <p className="text-xs text-foreground/30 mt-1 font-mono">
                  {api.key}
                </p>
              </div>
              <div className="px-3 py-1 bg-surface rounded text-xs text-foreground/30 border border-border">
                Set in .env
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Defaults */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5 text-accent" />
          Default Settings
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground/70">
              Default Vibe
            </label>
            <select className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary">
              <option>motivational</option>
              <option>educational</option>
              <option>social_awareness</option>
              <option>inspirational</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-foreground/70">
              Default Platform
            </label>
            <select className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary">
              <option value="16:9">YouTube (16:9)</option>
              <option value="9:16">Instagram Reels (9:16)</option>
              <option value="1:1">Facebook Feed (1:1)</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="mt-6 px-6 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/80 flex items-center gap-2 transition-colors"
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Defaults
            </>
          )}
        </button>
      </div>

      {/* Info */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-6">
        <h3 className="font-medium mb-2">About AI Video Creator</h3>
        <p className="text-sm text-foreground/50 leading-relaxed">
          This application creates AI-generated videos using your cloned voice
          (ElevenLabs) and look-alike avatar (HeyGen). All videos include a
          mandatory AI-generated content disclaimer. Videos are designed for
          positive social impact messaging.
        </p>
        <div className="mt-4 flex gap-4 text-xs text-foreground/30">
          <span>ElevenLabs for Voice</span>
          <span>HeyGen for Avatar</span>
          <span>Groq/Llama for Scripts</span>
          <span>FFmpeg for Processing</span>
        </div>
      </div>
    </div>
  );
}
