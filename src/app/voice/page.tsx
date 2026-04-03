"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Mic,
  Upload,
  Play,
  Loader2,
  CheckCircle2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Volume2,
  Square,
} from "lucide-react";
import { useVoices } from "@/hooks/useApi";
import useSWR from "swr";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

// STS-optimized presets: similarity_boost must stay >= 0.92 to preserve voice identity
const PRESETS = [
  { name: "Natural", stability: 0.50, similarityBoost: 0.95, styleExaggeration: 0.0, speakerBoost: true },
  { name: "Expressive", stability: 0.40, similarityBoost: 0.92, styleExaggeration: 0.15, speakerBoost: true },
  { name: "Calm", stability: 0.65, similarityBoost: 0.95, styleExaggeration: 0.0, speakerBoost: true },
  { name: "Energetic", stability: 0.38, similarityBoost: 0.92, styleExaggeration: 0.20, speakerBoost: true },
];

const SARVAM_SPEAKERS = [
  { value: "priya", label: "Priya (Female)" },
  { value: "ritu", label: "Ritu (Female)" },
  { value: "neha", label: "Neha (Female)" },
  { value: "aditya", label: "Aditya (Male)" },
  { value: "rahul", label: "Rahul (Male)" },
  { value: "anand", label: "Anand (Male)" },
];

interface TuningSettings {
  stability: number;
  similarityBoost: number;
  styleExaggeration: number;
  speakerBoost: boolean;
  sarvamSpeaker: string;
  sarvamPace: number;
}

export default function VoicePage() {
  const { data: voices, mutate } = useVoices();
  const { data: savedTuning, mutate: mutateTuning } = useSWR<TuningSettings>("/api/voice/tuning", fetcher);

  // Clone state
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  // Test state
  const [testText, setTestText] = useState(
    "કેમ છો તમે, હું તમારા બધા ની સાથે જોડાવા અને મદદ કરવા આવ્યો છું. ચાલો સાથે મળીને સમાજ માટે કંઈક સારું કરીએ."
  );
  const [playing, setPlaying] = useState(false);
  const [playingPreset, setPlayingPreset] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Tuning state
  const [tuning, setTuning] = useState<TuningSettings>({
    stability: 0.5,
    similarityBoost: 0.95,
    styleExaggeration: 0.0,
    speakerBoost: true,
    sarvamSpeaker: "priya",
    sarvamPace: 1.0,
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const hasVoice = voices && voices.length > 0;

  useEffect(() => {
    if (savedTuning) {
      setTuning({
        ...savedTuning,
        // Clamp to STS-safe ranges
        similarityBoost: Math.max(0.88, savedTuning.similarityBoost ?? 0.95),
        styleExaggeration: Math.min(0.3, savedTuning.styleExaggeration ?? 0.0),
      });
    }
  }, [savedTuning]);

  function updateTuning(key: keyof TuningSettings, value: number | boolean | string) {
    setTuning((prev) => ({ ...prev, [key]: value }));
  }

  // Stop any currently playing audio
  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
    setPlayingPreset(null);
  }

  // Play voice with given tuning settings
  const playWithSettings = useCallback(
    async (overrides: Partial<TuningSettings> = {}, presetName?: string) => {
      if (!hasVoice) return;
      const voiceId = voices[0].elevenLabsVoiceId;

      stopAudio();
      setPlaying(true);
      if (presetName) setPlayingPreset(presetName);

      const params = { ...tuning, ...overrides };

      try {
        const res = await fetch("/api/voice/test", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: testText,
            voiceId,
            stability: params.stability,
            similarityBoost: params.similarityBoost,
            style: params.styleExaggeration,
            speakerBoost: params.speakerBoost,
            speaker: params.sarvamSpeaker,
            pace: params.sarvamPace,
          }),
        });
        const data = await res.json();
        if (data.error) {
          alert(data.error);
          setPlaying(false);
          setPlayingPreset(null);
          return;
        }
        if (data.url) {
          const audio = new Audio(data.url);
          audioRef.current = audio;
          audio.onended = () => {
            setPlaying(false);
            setPlayingPreset(null);
          };
          audio.onerror = () => {
            setPlaying(false);
            setPlayingPreset(null);
          };
          audio.play();
        }
      } catch {
        setPlaying(false);
        setPlayingPreset(null);
      }
    },
    [hasVoice, voices, testText, tuning]
  );

  // Apply preset and auto-play
  function applyPreset(preset: (typeof PRESETS)[0]) {
    const newTuning = {
      ...tuning,
      stability: preset.stability,
      similarityBoost: preset.similarityBoost,
      styleExaggeration: preset.styleExaggeration,
      speakerBoost: preset.speakerBoost,
    };
    setTuning(newTuning);
    playWithSettings(
      {
        stability: preset.stability,
        similarityBoost: preset.similarityBoost,
        styleExaggeration: preset.styleExaggeration,
        speakerBoost: preset.speakerBoost,
      },
      preset.name
    );
  }

  async function handleClone() {
    if (!name || files.length === 0) return;
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      files.forEach((f) => formData.append("files", f));
      const res = await fetch("/api/voice/clone", { method: "POST", body: formData });
      if (!res.ok) throw new Error(await res.text());
      setFiles([]);
      setName("");
      mutate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Clone failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTuning() {
    setSaving(true);
    try {
      await fetch("/api/voice/tuning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tuning),
      });
      mutateTuning(tuning);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8 max-w-7xl">
      <h1 className="text-3xl font-bold mb-2">Voice Setup</h1>
      <p className="text-foreground/60 mb-8">
        Clone your voice, test it, and fine-tune it to sound exactly like you.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: Clone + Test */}
        <div className="space-y-6">
          {/* Clone Section */}
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4">Clone New Voice</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-foreground/70">Voice Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., My Voice"
                className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-foreground/70">Audio Samples</label>
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
              >
                <Upload className="w-6 h-6 mx-auto mb-2 text-foreground/30" />
                <p className="text-sm text-foreground/50">Click to upload MP3, WAV, or M4A</p>
                <p className="text-xs text-foreground/30 mt-1">3-5 samples recommended</p>
              </div>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="audio/*"
                className="hidden"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              {files.length > 0 && (
                <div className="mt-3 space-y-1">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-foreground/60 bg-surface-light px-3 py-1.5 rounded-lg">
                      <Mic className="w-3 h-3 text-primary-light" />
                      <span className="flex-1 truncate text-xs">{f.name}</span>
                      <span className="text-foreground/30 text-xs">{(f.size / 1024 / 1024).toFixed(1)}MB</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={handleClone}
              disabled={loading || !name || files.length === 0}
              className="w-full py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Cloning...</>
              ) : (
                <><Mic className="w-4 h-4" /> Clone Voice</>
              )}
            </button>
          </div>

          {/* Your Voices + Test */}
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4">
              Your Voices ({voices?.length || 0})
            </h2>

            {!hasVoice ? (
              <div className="text-center py-6">
                <Mic className="w-8 h-8 mx-auto mb-2 text-foreground/20" />
                <p className="text-foreground/40 text-sm">No voices cloned yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/70">
                    Test Text (Gujarati)
                  </label>
                  <textarea
                    value={testText}
                    onChange={(e) => setTestText(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary resize-none text-sm"
                  />
                </div>

                {voices.map(
                  (voice: {
                    id: string;
                    name: string;
                    elevenLabsVoiceId: string;
                    sampleCount: number;
                  }) => (
                    <div
                      key={voice.id}
                      className="flex items-center gap-3 bg-surface-light border border-border rounded-xl p-3"
                    >
                      <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-primary-light" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm">{voice.name}</h3>
                        <p className="text-xs text-foreground/40">{voice.sampleCount} samples</p>
                      </div>
                      <button
                        onClick={() => {
                          if (playing) {
                            stopAudio();
                          } else {
                            playWithSettings();
                          }
                        }}
                        className="px-3 py-1.5 bg-surface border border-border rounded-lg text-sm hover:border-primary/50 transition-colors flex items-center gap-1.5"
                      >
                        {playing && !playingPreset ? (
                          <><Square className="w-3 h-3" /> Stop</>
                        ) : (
                          <><Play className="w-3 h-3" /> Test</>
                        )}
                      </button>
                    </div>
                  )
                )}

                {playing && (
                  <div className="flex items-center gap-2 text-xs text-primary-light">
                    <Volume2 className="w-3 h-3 animate-pulse" />
                    Playing {playingPreset ? `"${playingPreset}" preset` : "with current settings"}...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Voice Tuning */}
        <div className="space-y-6">
          <div className={`bg-surface border border-border rounded-xl p-6 ${!hasVoice ? "opacity-50 pointer-events-none" : ""}`}>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-lg font-semibold">Voice Tuning</h2>
              <button
                onClick={() =>
                  setTuning({
                    stability: 0.5,
                    similarityBoost: 0.95,
                    styleExaggeration: 0.0,
                    speakerBoost: true,
                    sarvamSpeaker: "priya",
                    sarvamPace: 1.0,
                  })
                }
                className="flex items-center gap-1 text-xs text-foreground/40 hover:text-foreground transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
            <p className="text-xs text-foreground/40 mb-5">
              Change any setting and it auto-plays so you can hear the difference
            </p>

            {/* Presets - click to apply + auto-play */}
            <div className="grid grid-cols-4 gap-2 mb-6">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => applyPreset(preset)}
                  disabled={playing}
                  className={`py-2 px-2 rounded-lg border text-center transition-all text-xs font-medium disabled:opacity-50 ${
                    playingPreset === preset.name
                      ? "border-primary bg-primary/20 text-primary-light"
                      : tuning.stability === preset.stability &&
                        tuning.similarityBoost === preset.similarityBoost &&
                        tuning.styleExaggeration === preset.styleExaggeration
                      ? "border-primary/30 bg-primary/10 text-foreground"
                      : "border-border hover:border-primary/30 text-foreground/60"
                  }`}
                >
                  {playingPreset === preset.name && (
                    <Loader2 className="w-3 h-3 animate-spin mx-auto mb-1" />
                  )}
                  {preset.name}
                </button>
              ))}
            </div>

            {/* Sliders */}
            <div className="space-y-6">
              <TuningSlider
                label="Stability"
                description="Higher = consistent, Lower = expressive"
                value={tuning.stability}
                onChange={(v) => updateTuning("stability", v)}
                color="#00FFD1"
              />
              <TuningSlider
                label="Similarity Boost"
                description="How closely it matches YOUR voice (keep high!)"
                value={tuning.similarityBoost}
                onChange={(v) => updateTuning("similarityBoost", v)}
                color="#FFD700"
                min={0.88}
                max={1}
              />
              <TuningSlider
                label="Style Exaggeration"
                description="Keep low for most natural sound"
                value={tuning.styleExaggeration}
                onChange={(v) => updateTuning("styleExaggeration", v)}
                color="#B388FF"
                min={0}
                max={0.3}
              />

              {/* Speaker Boost Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">Speaker Boost</p>
                  <p className="text-xs text-foreground/40">Enhances voice clarity</p>
                </div>
                <button
                  onClick={() => updateTuning("speakerBoost", !tuning.speakerBoost)}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    tuning.speakerBoost ? "bg-primary" : "bg-surface-light"
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                      tuning.speakerBoost ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                    style={{ width: 18, height: 18, transform: tuning.speakerBoost ? "translateX(22px)" : "translateX(2px)" }}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Speaking Pace */}
          <div className={`bg-surface border border-border rounded-xl p-6 ${!hasVoice ? "opacity-50 pointer-events-none" : ""}`}>
            <h2 className="text-sm font-semibold mb-3">Speaking Speed</h2>
            <TuningSlider
              label="Pace"
              description="How fast your voice speaks"
              value={tuning.sarvamPace}
              onChange={(v) => updateTuning("sarvamPace", v)}
              color="#06b6d4"
              min={0.5}
              max={1.5}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => playWithSettings()}
              disabled={playing || !hasVoice}
              className="flex-1 py-2.5 bg-surface-light border border-border rounded-xl font-medium hover:border-primary/50 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors text-sm"
            >
              {playing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Playing...</>
              ) : (
                <><Play className="w-4 h-4" /> Test Voice</>
              )}
            </button>
            <button
              onClick={handleSaveTuning}
              disabled={saving || !hasVoice}
              className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors text-sm"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : savedMsg ? (
                <><CheckCircle2 className="w-4 h-4" /> Saved!</>
              ) : (
                <><Save className="w-4 h-4" /> Save Tuning</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TuningSlider({
  label,
  description,
  value,
  onChange,
  color,
  min = 0,
  max = 1,
}: {
  label: string;
  description: string;
  value: number;
  onChange: (v: number) => void;
  color: string;
  min?: number;
  max?: number;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const step = 0.05;

  return (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <p className="font-medium text-sm">{label}</p>
        <span className="text-xs font-mono" style={{ color }}>{Math.round(pct)}%</span>
      </div>
      <p className="text-xs text-foreground/40 mb-2">{description}</p>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))}
          className="w-6 h-6 rounded-full bg-surface-light border border-border flex items-center justify-center hover:border-primary/50"
        >
          <Minus className="w-2.5 h-2.5" />
        </button>
        <div className="flex-1 relative">
          <div className="h-1.5 bg-surface-light rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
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
          onClick={() => onChange(Math.min(max, Math.round((value + step) * 100) / 100))}
          className="w-6 h-6 rounded-full bg-surface-light border border-border flex items-center justify-center hover:border-primary/50"
        >
          <Plus className="w-2.5 h-2.5" />
        </button>
      </div>
    </div>
  );
}
