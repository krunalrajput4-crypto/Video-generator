"use client";

import { useState } from "react";
import {
  Sparkles,
  Loader2,
  Wand2,
  Video,
  Download,
  RefreshCw,
  Sun,
  Moon,
  Mic,
  User,
} from "lucide-react";
import { useVoices, useAvatars, useVideoStatus } from "@/hooks/useApi";
import Link from "next/link";

const VIBES = [
  "motivational",
  "educational",
  "social_awareness",
  "calming",
  "energetic",
  "conversational",
  "inspirational",
  "storytelling",
];

const AUDIENCES = [
  "general",
  "youth",
  "professionals",
  "students",
  "community leaders",
  "volunteers",
  "parents",
  "elderly",
];

const DURATIONS = [
  { value: "15s", label: "15 seconds (Reel)" },
  { value: "30s", label: "30 seconds (Short)" },
  { value: "60s", label: "1 minute" },
  { value: "3min", label: "3 minutes" },
];

const BACKGROUNDS = [
  { value: "#1a1a2e", label: "Dark Studio" },
  { value: "#f0f0f0", label: "Light Studio" },
  { value: "#0f4c75", label: "Professional Blue" },
  { value: "#1b5e20", label: "Nature Green" },
  { value: "#4a148c", label: "Creative Purple" },
  { value: "#bf360c", label: "Warm Orange" },
  { value: "#01579b", label: "Sky Blue" },
  { value: "#212121", label: "Minimal Dark" },
];

const PLATFORMS = [
  { value: "9:16", label: "Instagram Reels / YouTube Shorts", icon: "9:16" },
  { value: "16:9", label: "YouTube / Facebook", icon: "16:9" },
  { value: "1:1", label: "Facebook / Instagram Feed", icon: "1:1" },
];

export default function CreatePage() {
  const { data: voices } = useVoices();
  const { data: avatars } = useAvatars();

  const [voiceId, setVoiceId] = useState("");
  const [avatarId, setAvatarId] = useState("");
  const [scriptMode, setScriptMode] = useState<"write" | "generate">("generate");
  const [script, setScript] = useState("");
  const [scriptTitle, setScriptTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [vibe, setVibe] = useState("motivational");
  const [audience, setAudience] = useState("general");
  const [duration, setDuration] = useState("60s");
  const [background, setBackground] = useState("#1a1a2e");
  const [timeOfDay, setTimeOfDay] = useState("day");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [additionalNotes, setAdditionalNotes] = useState("");

  const [generating, setGenerating] = useState(false);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const shouldPoll = videoId !== null;
  const { data: videoStatus } = useVideoStatus(videoId, shouldPoll);
  const isComplete = videoStatus?.status === "ready";
  const isFailed = videoStatus?.status === "failed";

  async function handleGenerateScript() {
    if (!topic) return;
    setGeneratingScript(true);
    setError(null);
    try {
      const res = await fetch("/api/script/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          vibe,
          audience,
          duration,
          additionalInstructions: additionalNotes,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setScript(data.content);
      setScriptTitle(data.title);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Script generation failed");
    } finally {
      setGeneratingScript(false);
    }
  }

  async function handleGenerateVideo() {
    if (!avatarId || !script) {
      setError("Please select an avatar and provide a script");
      return;
    }
    setGenerating(true);
    setError(null);
    setVideoId(null);
    try {
      const res = await fetch("/api/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: scriptTitle || "AI Video",
          scriptContent: script,
          voiceId: voiceId || undefined,
          avatarId,
          platform: "all",
          aspectRatio,
          background,
          timeOfDay,
          vibe,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setVideoId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video generation failed");
    } finally {
      setGenerating(false);
    }
  }

  const hasVoice = voices && voices.length > 0;
  const hasAvatar = avatars && avatars.length > 0;

  return (
    <div className="p-8 max-w-7xl">
      <h1 className="text-3xl font-bold mb-2">Create Video</h1>
      <p className="text-foreground/60 mb-8">
        Generate an AI video with your avatar and voice for social impact
      </p>

      {(!hasVoice || !hasAvatar) && (
        <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 mb-8">
          <p className="text-warning text-sm">
            {!hasVoice && (
              <>
                You need to{" "}
                <Link href="/voice" className="underline font-medium">
                  clone your voice
                </Link>{" "}
                first.{" "}
              </>
            )}
            {!hasAvatar && (
              <>
                You need to{" "}
                <Link href="/avatar" className="underline font-medium">
                  create an avatar
                </Link>{" "}
                first.
              </>
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Voice & Avatar Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface border border-border rounded-xl p-4">
              <label className="flex items-center gap-2 text-sm font-medium mb-3 text-foreground/70">
                <Mic className="w-4 h-4" /> Your Cloned Voice
              </label>
              <select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
              >
                <option value="">Auto-select latest voice</option>
                {voices?.map(
                  (v: { id: string; name: string }) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  )
                )}
              </select>
              <p className="text-xs text-foreground/40 mt-2">
                Your cloned voice via ElevenLabs — speaks any language including Gujarati
              </p>
            </div>
            <div className="bg-surface border border-border rounded-xl p-4">
              <label className="flex items-center gap-2 text-sm font-medium mb-3 text-foreground/70">
                <User className="w-4 h-4" /> Avatar
              </label>
              <select
                value={avatarId}
                onChange={(e) => setAvatarId(e.target.value)}
                className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary"
              >
                <option value="">Choose an avatar...</option>
                {avatars?.map(
                  (a: { id: string; name: string }) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {/* Script Section */}
          <div className="bg-surface border border-border rounded-xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <h2 className="text-lg font-semibold">Script</h2>
              <div className="flex bg-surface-light rounded-lg p-1">
                <button
                  onClick={() => setScriptMode("generate")}
                  className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
                    scriptMode === "generate"
                      ? "bg-primary text-white"
                      : "text-foreground/60 hover:text-foreground"
                  }`}
                >
                  AI Generate
                </button>
                <button
                  onClick={() => setScriptMode("write")}
                  className={`px-4 py-1.5 rounded-md text-sm transition-colors ${
                    scriptMode === "write"
                      ? "bg-primary text-white"
                      : "text-foreground/60 hover:text-foreground"
                  }`}
                >
                  Write Own
                </button>
              </div>
            </div>

            {scriptMode === "generate" && (
              <div className="space-y-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/70">
                    Topic / Intent
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Motivating youth to participate in community clean-up drives"
                    className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground/70">
                      Message Vibe
                    </label>
                    <select
                      value={vibe}
                      onChange={(e) => setVibe(e.target.value)}
                      className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary capitalize"
                    >
                      {VIBES.map((v) => (
                        <option key={v} value={v}>
                          {v.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground/70">
                      Target Audience
                    </label>
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground focus:outline-none focus:border-primary capitalize"
                    >
                      {AUDIENCES.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/70">
                    Duration
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {DURATIONS.map((d) => (
                      <button
                        key={d.value}
                        onClick={() => setDuration(d.value)}
                        className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                          duration === d.value
                            ? "bg-primary/20 border-primary/50 text-primary-light"
                            : "border-border text-foreground/50 hover:border-primary/30"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/70">
                    Additional Notes (optional)
                  </label>
                  <textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Any specific points you want covered..."
                    rows={2}
                    className="w-full px-4 py-2.5 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary resize-none"
                  />
                </div>

                <button
                  onClick={handleGenerateScript}
                  disabled={generatingScript || !topic}
                  className="px-6 py-2.5 bg-accent text-white rounded-lg font-medium hover:bg-accent/80 disabled:opacity-50 flex items-center gap-2 transition-colors"
                >
                  {generatingScript ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Generate Script
                    </>
                  )}
                </button>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2 text-foreground/70">
                {scriptMode === "generate" ? "Generated Script" : "Your Script"}
              </label>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder={
                  scriptMode === "generate"
                    ? "Script will appear here after generation..."
                    : "Write your video script here..."
                }
                rows={8}
                className="w-full px-4 py-3 bg-surface-light border border-border rounded-lg text-foreground placeholder-foreground/30 focus:outline-none focus:border-primary resize-none font-mono text-sm leading-relaxed"
              />
              <div className="flex justify-between mt-2 text-xs text-foreground/40">
                <span>{script.split(/\s+/).filter(Boolean).length} words</span>
                <span>
                  ~{Math.ceil(script.split(/\s+/).filter(Boolean).length / 2.5)}s
                  speaking time
                </span>
              </div>
            </div>
          </div>

          {/* Visual Settings */}
          <div className="bg-surface border border-border rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4">Visual Settings</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-3 text-foreground/70">
                  Background
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.value}
                      onClick={() => setBackground(bg.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                        background === bg.value
                          ? "border-primary/50 bg-primary/10"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <div
                        className="w-5 h-5 rounded-full border border-border/50"
                        style={{ backgroundColor: bg.value }}
                      />
                      <span className="text-foreground/70 text-xs">
                        {bg.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-3 text-foreground/70">
                  Time of Day Feel
                </label>
                <div className="flex gap-3">
                  <button
                    onClick={() => setTimeOfDay("day")}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
                      timeOfDay === "day"
                        ? "border-warning/50 bg-warning/10 text-warning"
                        : "border-border text-foreground/50"
                    }`}
                  >
                    <Sun className="w-5 h-5" />
                    Day
                  </button>
                  <button
                    onClick={() => setTimeOfDay("night")}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
                      timeOfDay === "night"
                        ? "border-primary/50 bg-primary/10 text-primary-light"
                        : "border-border text-foreground/50"
                    }`}
                  >
                    <Moon className="w-5 h-5" />
                    Night
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-3 text-foreground/70">
                  Platform Format
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setAspectRatio(p.value)}
                      className={`flex flex-col items-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
                        aspectRatio === p.value
                          ? "border-primary/50 bg-primary/10"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <div
                        className={`border-2 border-foreground/30 rounded ${
                          p.value === "9:16"
                            ? "w-4 h-7"
                            : p.value === "16:9"
                            ? "w-8 h-5"
                            : "w-6 h-6"
                        }`}
                      />
                      <span className="text-xs text-foreground/60">
                        {p.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Preview & Generate */}
        <div className="space-y-4">
          <div className="bg-surface border border-border rounded-xl p-6 sticky top-8">
            <h2 className="text-lg font-semibold mb-4">Preview & Generate</h2>

            {/* Preview Mockup */}
            <div
              className="rounded-xl overflow-hidden mb-4 flex items-center justify-center"
              style={{
                backgroundColor: background,
                aspectRatio:
                  aspectRatio === "9:16"
                    ? "9/16"
                    : aspectRatio === "1:1"
                    ? "1/1"
                    : "16/9",
                maxHeight: 400,
              }}
            >
              {isComplete && videoStatus?.videoPath ? (
                <video
                  src={`/api/files/${videoStatus.videoPath.replace("./storage/", "")}`}
                  controls
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center p-6">
                  <Video className="w-12 h-12 mx-auto mb-3 text-white/20" />
                  <p className="text-white/40 text-sm">
                    {videoId
                      ? `Status: ${videoStatus?.status || "starting..."}`
                      : "Video preview will appear here"}
                  </p>
                  {videoId && !isComplete && !isFailed && (
                    <div className="mt-3">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto text-white/40" />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* AI Disclaimer Badge */}
            <div className="bg-warning/10 border border-warning/20 rounded-lg px-3 py-2 mb-4 text-center">
              <p className="text-xs text-warning">
                AI Generated Content - Disclaimer will be added to video
              </p>
            </div>

            {/* Summary */}
            <div className="space-y-2 mb-4 text-sm">
              <div className="flex justify-between text-foreground/50">
                <span>Voice</span>
                <span className="text-foreground/80">
                  {voiceId ? voices?.find((v: { id: string }) => v.id === voiceId)?.name : "Auto (latest)"}
                </span>
              </div>
              <div className="flex justify-between text-foreground/50">
                <span>Avatar</span>
                <span className="text-foreground/80">
                  {avatars?.find((a: { id: string }) => a.id === avatarId)?.name || "Not selected"}
                </span>
              </div>
              <div className="flex justify-between text-foreground/50">
                <span>Vibe</span>
                <span className="text-foreground/80 capitalize">
                  {vibe.replace("_", " ")}
                </span>
              </div>
              <div className="flex justify-between text-foreground/50">
                <span>Format</span>
                <span className="text-foreground/80">{aspectRatio}</span>
              </div>
              <div className="flex justify-between text-foreground/50">
                <span>Script</span>
                <span className="text-foreground/80">
                  {script ? `${script.split(/\s+/).filter(Boolean).length} words` : "No script"}
                </span>
              </div>
            </div>

            {error && (
              <div className="bg-error/10 border border-error/30 rounded-lg px-3 py-2 mb-4">
                <p className="text-xs text-error">{error}</p>
              </div>
            )}

            {isFailed && (
              <div className="bg-error/10 border border-error/30 rounded-lg px-3 py-2 mb-4">
                <p className="text-xs text-error">
                  {videoStatus?.errorMessage || "Video generation failed"}
                </p>
              </div>
            )}

            <button
              onClick={handleGenerateVideo}
              disabled={generating || !avatarId || !script || (!!videoId && !isComplete && !isFailed)}
              className="w-full py-3 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Starting...
                </>
              ) : videoId && !isComplete && !isFailed ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Video
                </>
              )}
            </button>

            {isComplete && (
              <div className="mt-4 space-y-2">
                <a
                  href={`/api/files/${videoStatus.videoPath.replace("./storage/", "")}`}
                  download
                  className="w-full py-2.5 bg-success/20 text-success border border-success/30 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-success/30 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Video
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
