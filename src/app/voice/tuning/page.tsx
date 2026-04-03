"use client";

import { useState, useEffect } from "react";
import {
  Sliders,
  RotateCcw,
  Save,
  CheckCircle2,
  Loader2,
  Play,
  Volume2,
  Minus,
  Plus,
} from "lucide-react";
import useSWR from "swr";
import Link from "next/link";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const PRESETS = [
  {
    name: "Natural",
    desc: "Closest to your real voice",
    stability: 0.5,
    similarityBoost: 0.9,
    styleExaggeration: 0.0,
    speakerBoost: true,
  },
  {
    name: "Expressive",
    desc: "More emotion and variation",
    stability: 0.3,
    similarityBoost: 0.85,
    styleExaggeration: 0.3,
    speakerBoost: true,
  },
  {
    name: "Calm",
    desc: "Steady and soothing tone",
    stability: 0.75,
    similarityBoost: 0.9,
    styleExaggeration: 0.0,
    speakerBoost: true,
  },
  {
    name: "Energetic",
    desc: "Dynamic and upbeat",
    stability: 0.35,
    similarityBoost: 0.85,
    styleExaggeration: 0.35,
    speakerBoost: true,
  },
];

const SARVAM_SPEAKERS = [
  { value: "priya", label: "Priya (Female)" },
  { value: "ritu", label: "Ritu (Female)" },
  { value: "neha", label: "Neha (Female)" },
  { value: "shreya", label: "Shreya (Female)" },
  { value: "aditya", label: "Aditya (Male)" },
  { value: "rahul", label: "Rahul (Male)" },
  { value: "amit", label: "Amit (Male)" },
  { value: "anand", label: "Anand (Male)" },
  { value: "dev", label: "Dev (Male)" },
];

interface TuningSettings {
  stability: number;
  similarityBoost: number;
  styleExaggeration: number;
  speakerBoost: boolean;
  sarvamSpeaker: string;
  sarvamPace: number;
}

export default function VoiceTuningPage() {
  const { data: saved, mutate } = useSWR<TuningSettings>(
    "/api/voice/tuning",
    fetcher
  );
  const { data: voices } = useSWR("/api/voice/list", fetcher);

  const [settings, setSettings] = useState<TuningSettings>({
    stability: 0.5,
    similarityBoost: 0.85,
    styleExaggeration: 0.0,
    speakerBoost: true,
    sarvamSpeaker: "priya",
    sarvamPace: 1.0,
  });

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [testing, setTesting] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (saved) {
      setSettings(saved);
    }
  }, [saved]);

  function update(key: keyof TuningSettings, value: number | boolean | string) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function applyPreset(preset: (typeof PRESETS)[0]) {
    setSettings((prev) => ({
      ...prev,
      stability: preset.stability,
      similarityBoost: preset.similarityBoost,
      styleExaggeration: preset.styleExaggeration,
      speakerBoost: preset.speakerBoost,
    }));
    setDirty(true);
  }

  function resetDefaults() {
    setSettings({
      stability: 0.5,
      similarityBoost: 0.85,
      styleExaggeration: 0.0,
      speakerBoost: true,
      sarvamSpeaker: "priya",
      sarvamPace: 1.0,
    });
    setDirty(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fetch("/api/voice/tuning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      mutate(settings);
      setDirty(false);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    const voiceId = voices?.[0]?.elevenLabsVoiceId;
    if (!voiceId) {
      alert("No cloned voice found. Clone your voice first.");
      return;
    }
    setTesting(true);
    try {
      const res = await fetch("/api/voice/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "કેમ છો તમે, હું તમારી સાથે છું. ચાલો સમાજ માટે કંઈક સારું કરીએ.",
          voiceId,
          stability: settings.stability,
          similarityBoost: settings.similarityBoost,
          style: settings.styleExaggeration,
          speakerBoost: settings.speakerBoost,
          speaker: settings.sarvamSpeaker,
          pace: settings.sarvamPace,
        }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      if (data.url) {
        const audio = new Audio(data.url);
        audio.onended = () => setTesting(false);
        audio.onerror = () => setTesting(false);
        audio.play();
      }
    } catch {
      setTesting(false);
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Sliders className="w-8 h-8 text-primary-light" />
          Voice Tuning
        </h1>
        <button
          onClick={resetDefaults}
          className="flex items-center gap-2 text-sm text-foreground/50 hover:text-foreground transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>
      <p className="text-foreground/60 mb-8">
        Fine-tune your cloned voice to sound more natural and exactly like you.
      </p>

      {/* Presets */}
      <div className="mb-8">
        <h2 className="text-sm font-medium text-foreground/70 mb-3">
          Quick Presets
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => applyPreset(preset)}
              className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.02] ${
                settings.stability === preset.stability &&
                settings.similarityBoost === preset.similarityBoost &&
                settings.styleExaggeration === preset.styleExaggeration
                  ? "border-primary/50 bg-primary/10"
                  : "border-border bg-surface hover:border-primary/30"
              }`}
            >
              <p className="font-medium text-sm">{preset.name}</p>
              <p className="text-xs text-foreground/40 mt-0.5">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ElevenLabs STS Parameters */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-1">
          Voice Clone Settings
        </h2>
        <p className="text-sm text-foreground/40 mb-6">
          Controls how ElevenLabs converts speech into your cloned voice
        </p>

        <div className="space-y-8">
          {/* Stability */}
          <SliderControl
            label="Stability"
            description="Higher = more consistent, predictable. Lower = more expressive, varied."
            value={settings.stability}
            onChange={(v) => update("stability", v)}
            color="#00FFD1"
            leftLabel="Expressive"
            rightLabel="Stable"
          />

          {/* Similarity Boost */}
          <SliderControl
            label="Similarity Boost"
            description="How closely the output matches your original voice. Higher = more like you."
            value={settings.similarityBoost}
            onChange={(v) => update("similarityBoost", v)}
            color="#FFD700"
            leftLabel="Less Similar"
            rightLabel="More Like You"
          />

          {/* Style Exaggeration */}
          <SliderControl
            label="Style Exaggeration"
            description="Amplifies the speaking style. Keep at 0 for most natural sound."
            value={settings.styleExaggeration}
            onChange={(v) => update("styleExaggeration", v)}
            color="#B388FF"
            leftLabel="None"
            rightLabel="Maximum"
          />

          {/* Speaker Boost */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Speaker Boost</p>
              <p className="text-xs text-foreground/40">
                Enhances voice clarity and similarity
              </p>
            </div>
            <button
              onClick={() => update("speakerBoost", !settings.speakerBoost)}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.speakerBoost ? "bg-primary" : "bg-surface-light"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${
                  settings.speakerBoost ? "translate-x-6" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Sarvam Source Voice Parameters */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-1">
          Gujarati Pronunciation Source
        </h2>
        <p className="text-sm text-foreground/40 mb-6">
          Controls the Sarvam voice that provides native Gujarati pronunciation
          before converting to your voice
        </p>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground/70">
              Source Speaker
            </label>
            <select
              value={settings.sarvamSpeaker}
              onChange={(e) => update("sarvamSpeaker", e.target.value)}
              className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
            >
              {SARVAM_SPEAKERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-foreground/30 mt-1">
              Try different speakers — some may produce better results after
              voice conversion
            </p>
          </div>

          <SliderControl
            label="Speaking Pace"
            description="Speed of the source Gujarati speech"
            value={settings.sarvamPace}
            onChange={(v) => update("sarvamPace", v)}
            color="#06b6d4"
            min={0.5}
            max={1.5}
            step={0.05}
            leftLabel="Slower"
            rightLabel="Faster"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleTest}
          disabled={testing}
          className="flex-1 py-3 bg-surface-light border border-border rounded-xl font-medium hover:border-primary/50 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
        >
          {testing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Playing...
            </>
          ) : (
            <>
              <Play className="w-5 h-5" />
              Test Voice
            </>
          )}
        </button>

        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="flex-1 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
        >
          {saving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : savedMsg ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Settings
            </>
          )}
        </button>
      </div>

      <div className="mt-4 text-center">
        <Link
          href="/voice"
          className="text-sm text-primary-light hover:underline"
        >
          Back to Voice Setup
        </Link>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  description,
  value,
  onChange,
  color,
  leftLabel,
  rightLabel,
  min = 0,
  max = 1,
  step = 0.05,
}: {
  label: string;
  description: string;
  value: number;
  onChange: (v: number) => void;
  color: string;
  leftLabel: string;
  rightLabel: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  const pct = ((value - min) / (max - min)) * 100;

  function adjust(delta: number) {
    const next = Math.round((value + delta) * 100) / 100;
    onChange(Math.max(min, Math.min(max, next)));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <p className="font-medium text-sm">{label}</p>
        <span className="text-sm font-mono" style={{ color }}>
          {Math.round(pct)}%
        </span>
      </div>
      <p className="text-xs text-foreground/40 mb-3">{description}</p>

      <div className="flex items-center gap-3">
        <button
          onClick={() => adjust(-step)}
          className="w-7 h-7 rounded-full bg-surface-light border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
        >
          <Minus className="w-3 h-3" />
        </button>

        <div className="flex-1 relative">
          <div className="h-2 bg-surface-light rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, backgroundColor: color }}
            />
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        <button
          onClick={() => adjust(step)}
          className="w-7 h-7 rounded-full bg-surface-light border border-border flex items-center justify-center hover:border-primary/50 transition-colors"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>

      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-foreground/30">{leftLabel}</span>
        <span className="text-[10px] text-foreground/30">{rightLabel}</span>
      </div>
    </div>
  );
}
