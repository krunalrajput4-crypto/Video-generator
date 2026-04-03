"use client";

import Link from "next/link";
import { Mic, User, Sparkles, ArrowRight, Video, CheckCircle2 } from "lucide-react";
import { useVoices, useAvatars, useVideos } from "@/hooks/useApi";

export default function Dashboard() {
  const { data: voices } = useVoices();
  const { data: avatars } = useAvatars();
  const { data: videos } = useVideos();

  const hasVoice = voices && voices.length > 0;
  const hasAvatar = avatars && avatars.length > 0;
  const videoCount = videos?.length || 0;

  const steps = [
    {
      title: "Clone Your Voice",
      description: "Upload voice samples to create your AI voice clone",
      icon: Mic,
      href: "/voice",
      done: hasVoice,
    },
    {
      title: "Create Your Avatar",
      description: "Upload a video to create your look-alike AI avatar",
      icon: User,
      href: "/avatar",
      done: hasAvatar,
    },
    {
      title: "Generate Your First Video",
      description: "Write a script and generate your AI video",
      icon: Sparkles,
      href: "/create",
      done: videoCount > 0,
    },
  ];

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-2">
          Welcome to AI Video Creator
        </h1>
        <p className="text-foreground/60 text-lg">
          Create powerful social impact videos with your AI avatar and voice
        </p>
      </div>

      {/* Setup Progress */}
      <section className="mb-12">
        <h2 className="text-xl font-semibold mb-4">Get Started</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <Link
                key={i}
                href={step.href}
                className={`group relative p-6 rounded-xl border transition-all hover:scale-[1.02] ${
                  step.done
                    ? "bg-success/5 border-success/30"
                    : "bg-surface border-border hover:border-primary/50"
                }`}
              >
                {step.done && (
                  <CheckCircle2 className="absolute top-4 right-4 w-5 h-5 text-success" />
                )}
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                    step.done
                      ? "bg-success/20"
                      : "bg-primary/20"
                  }`}
                >
                  <Icon className={`w-6 h-6 ${step.done ? "text-success" : "text-primary-light"}`} />
                </div>
                <h3 className="font-semibold mb-1">
                  Step {i + 1}: {step.title}
                </h3>
                <p className="text-sm text-foreground/50">{step.description}</p>
                <div className="mt-4 flex items-center gap-1 text-sm text-primary-light opacity-0 group-hover:opacity-100 transition-opacity">
                  {step.done ? "Manage" : "Get started"}
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Stats */}
      <section className="mb-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: "Cloned Voices", value: voices?.length || 0, color: "text-primary-light" },
            { label: "Avatars", value: avatars?.length || 0, color: "text-accent" },
            { label: "Videos Created", value: videoCount, color: "text-success" },
            { label: "Ready to Upload", value: Array.isArray(videos) ? videos.filter((v: { status: string }) => v.status === "ready").length : 0, color: "text-warning" },
          ].map((stat, i) => (
            <div key={i} className="bg-surface border border-border rounded-xl p-5">
              <p className="text-sm text-foreground/50">{stat.label}</p>
              <p className={`text-3xl font-bold mt-1 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Videos */}
      {videoCount > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Recent Videos</h2>
            <Link
              href="/library"
              className="text-sm text-primary-light hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {videos?.slice(0, 3).map((video: { id: string; title: string; status: string; platform: string; createdAt: string }) => (
              <div
                key={video.id}
                className="bg-surface border border-border rounded-xl p-5"
              >
                <div className="w-full aspect-video bg-surface-light rounded-lg mb-3 flex items-center justify-center">
                  <Video className="w-8 h-8 text-foreground/20" />
                </div>
                <h3 className="font-medium text-sm truncate">{video.title}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      video.status === "ready"
                        ? "bg-success/20 text-success"
                        : video.status === "failed"
                        ? "bg-error/20 text-error"
                        : "bg-warning/20 text-warning"
                    }`}
                  >
                    {video.status}
                  </span>
                  <span className="text-xs text-foreground/40">
                    {video.platform}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      {hasVoice && hasAvatar && (
        <div className="mt-10 p-8 rounded-2xl bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 text-center">
          <h2 className="text-2xl font-bold mb-2">Ready to Create?</h2>
          <p className="text-foreground/60 mb-6">
            Your voice and avatar are set up. Start creating impactful videos.
          </p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/80 transition-colors"
          >
            <Sparkles className="w-5 h-5" />
            Create New Video
          </Link>
        </div>
      )}
    </div>
  );
}
