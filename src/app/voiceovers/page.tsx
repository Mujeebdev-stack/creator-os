"use client";

import React, { useEffect, useState } from "react";
import { Mic, Volume2, Download, Trash2, Sparkles, Sliders } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { useAIGenerator } from "@/lib/hooks/useAIGenerator";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Label,
  Select,
  Textarea
} from "@/components/ui/primitives";
import type { ScriptRecord, VoiceoverRecord } from "@/lib/types";

const PROVIDER_VOICES: Record<string, Array<{ id: string; label: string; supportsEmotion: boolean }>> = {
  openai_tts: [
    { id: "onyx", label: "Onyx (Deep Documentary)", supportsEmotion: false },
    { id: "alloy", label: "Alloy (Neutral Explainer)", supportsEmotion: false },
    { id: "echo", label: "Echo (Warm Conversational)", supportsEmotion: false },
    { id: "nova", label: "Nova (Crisp Educational)", supportsEmotion: false },
    { id: "shimmer", label: "Shimmer (Clear Narrator)", supportsEmotion: false }
  ],
  elevenlabs: [
    { id: "21m00Tcm4TlvDq8ikWAM", label: "Rachel (Expressive Narration)", supportsEmotion: true },
    { id: "ErXwobaYiN019PkySvjV", label: "Antoni (Documentary)", supportsEmotion: true },
    { id: "VR6AewLTigWG4xSOukaG", label: "Arnold (Dramatic)", supportsEmotion: true }
  ],
  google_tts: [
    { id: "en-US-Neural2-D", label: "English US Neural2-D", supportsEmotion: false },
    { id: "ur-IN-Wavenet-A", label: "Urdu / Hindi WaveNet", supportsEmotion: false },
    { id: "hi-IN-Neural2-B", label: "Hindi Neural2-B", supportsEmotion: false }
  ]
};

export default function VoiceoversPage() {
  const { setProjectContextHint, notify } = useApp();
  const { runAI, generating } = useAIGenerator();
  const voiceovers = useWorkspaceCollection<VoiceoverRecord>("voiceovers");
  const scripts = useWorkspaceCollection<ScriptRecord>("scripts");

  const [form, setForm] = useState({
    title: "",
    script_id: "",
    provider: "openai_tts",
    voice_id: "onyx",
    language: "English",
    emotion: "Documentary",
    speed: 1.0,
    audio_format: "mp3" as "mp3" | "wav",
    input_text: ""
  });

  useEffect(() => {
    setProjectContextHint("Voiceover Studio");
  }, [setProjectContextHint]);

  const handleLoadScript = (scriptId: string) => {
    const s = scripts.items.find((x) => x.id === scriptId);
    if (!s) return;
    setForm((prev) => ({
      ...prev,
      script_id: s.id,
      title: `${s.title} — Narration`,
      language: s.language || prev.language,
      input_text: s.content_md.replace(/^#+\s*/gm, "")
    }));
  };

  const previewBrowserSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      notify("Browser SpeechSynthesis unavailable", "error");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(form.input_text.slice(0, 800));
    utter.rate = form.speed;
    window.speechSynthesis.speak(utter);
    notify("Playing free local browser preview", "info");
  };

  const handleGenerateAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.input_text.trim()) return;
    const res = await runAI("voiceover_audio", form);
    if (res?.audioDataUrl) {
      await voiceovers.createItem({
        title: form.title || "Generated Voiceover",
        script_id: form.script_id || null,
        provider: form.provider,
        voice_id: form.voice_id,
        language: form.language,
        emotion: form.emotion,
        speed: form.speed,
        input_text: form.input_text,
        audio_format: form.audio_format,
        audio_url: res.audioDataUrl,
        duration_seconds: res.durationSeconds || 0,
        estimated_cost_usd: res.estimatedCostUsd || 0,
        status: "generated"
      });
    } else {
      await voiceovers.createItem({
        title: form.title || "Prepared Narration Script",
        script_id: form.script_id || null,
        provider: form.provider,
        voice_id: form.voice_id,
        language: form.language,
        emotion: form.emotion,
        speed: form.speed,
        input_text: form.input_text,
        audio_format: form.audio_format,
        audio_url: null,
        duration_seconds: Math.max(
          1,
          Math.round(form.input_text.trim().split(/\s+/).filter(Boolean).length / 2.4)
        ),
        estimated_cost_usd: 0,
        status: "prepared"
      });
    }
  };

  const currentVoices = PROVIDER_VOICES[form.provider] || PROVIDER_VOICES.openai_tts;

  return (
    <AppShell
      title="Voiceover Studio"
      description="Multi-provider TTS narration (OpenAI, ElevenLabs, Google Cloud TTS), pacing controls, local speech audition, and MP3/WAV export."
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-6">
          <AlertBanner
            tone="info"
            message="Supports English, Urdu, Roman Urdu, and Hindi depending on selected provider voice availability. Use Browser Audition anytime for $0 pacing checks."
          />

          <form onSubmit={handleGenerateAudio} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Load from Saved Script</Label>
                <Select
                  value={form.script_id}
                  onChange={(e) => handleLoadScript(e.target.value)}
                >
                  <option value="">Manual narration input</option>
                  {scripts.items.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Voiceover Title</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Episode 12 Full Narration"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>TTS Provider</Label>
                <Select
                  value={form.provider}
                  onChange={(e) => {
                    const p = e.target.value;
                    const firstVoice = PROVIDER_VOICES[p]?.[0]?.id || "onyx";
                    setForm({ ...form, provider: p, voice_id: firstVoice });
                  }}
                >
                  <option value="openai_tts">OpenAI Audio TTS</option>
                  <option value="elevenlabs">ElevenLabs</option>
                  <option value="google_tts">Google Cloud TTS</option>
                </Select>
              </div>
              <div>
                <Label>Voice Actor</Label>
                <Select
                  value={form.voice_id}
                  onChange={(e) => setForm({ ...form, voice_id: e.target.value })}
                >
                  {currentVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Language</Label>
                <Select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                >
                  <option>English</option>
                  <option>Urdu</option>
                  <option>Roman Urdu</option>
                  <option>Hindi</option>
                  <option>Spanish</option>
                </Select>
              </div>
              <div>
                <Label>Delivery Tone</Label>
                <Select
                  value={form.emotion}
                  onChange={(e) => setForm({ ...form, emotion: e.target.value })}
                >
                  <option>Documentary</option>
                  <option>Dramatic</option>
                  <option>Conversational</option>
                  <option>Excited</option>
                  <option>Calm</option>
                  <option>Suspenseful</option>
                  <option>Educational</option>
                </Select>
              </div>
              <div>
                <Label>Export Format</Label>
                <Select
                  value={form.audio_format}
                  onChange={(e) => setForm({ ...form, audio_format: e.target.value as "mp3" | "wav" })}
                >
                  <option value="mp3">MP3</option>
                  <option value="wav">WAV</option>
                </Select>
              </div>
            </div>

            <div>
              <Label className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <Sliders className="h-3 w-3" /> Pacing Speed: {form.speed.toFixed(2)}x
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, input_text: `${p.input_text} ... ` }))
                  }
                  className="text-[11px] text-[var(--accent-primary)] hover:underline"
                >
                  + Insert Beat Pause
                </button>
              </Label>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={form.speed}
                onChange={(e) => setForm({ ...form, speed: Number(e.target.value) })}
                className="w-full accent-[#B8A0FF]"
              />
            </div>

            <div>
              <Label>Narration Text</Label>
              <Textarea
                required
                value={form.input_text}
                onChange={(e) => setForm({ ...form, input_text: e.target.value })}
                placeholder="Paste narration text with paragraph breaks for natural pacing..."
                className="min-h-[180px]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={previewBrowserSpeech}>
                <Volume2 className="h-3.5 w-3.5" /> Free Browser Audition
              </Button>
              <Button type="submit" loading={generating}>
                <Sparkles className="h-3.5 w-3.5" /> Generate & Save Voiceover
              </Button>
            </div>
          </form>
        </Card>

        <Card className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Mic className="h-4 w-4 text-[#73D7C1]" /> Voiceover Library & Exports
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">
              Audio cleanup & loudness normalization hooks ready for FFmpeg/external audio APIs
            </span>
          </div>
          <div className="space-y-2.5">
            {voiceovers.items.map((vo) => (
              <div
                key={vo.id}
                className="rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] p-3 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{vo.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {vo.provider} ({vo.voice_id}) • {vo.language} • ~{vo.duration_seconds}s • ${vo.estimated_cost_usd.toFixed(4)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={vo.status === "generated" ? "mint" : "neutral"}>
                      {vo.status}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => voiceovers.deleteItem(vo.id)}
                      className="text-[var(--text-secondary)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {vo.audio_url ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <audio controls src={vo.audio_url} className="h-8 flex-1" />
                    <a
                      href={vo.audio_url}
                      download={`${vo.title.replace(/[^a-z0-9-_]+/gi, "_")}.${vo.audio_format}`}
                    >
                      <Button size="sm" variant="outline">
                        <Download className="h-3.5 w-3.5" /> {vo.audio_format.toUpperCase()}
                      </Button>
                    </a>
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Narration text saved. Configure {vo.provider} API key in AI Studio to render downloadable {vo.audio_format.toUpperCase()}.
                  </p>
                )}
              </div>
            ))}
            {voiceovers.items.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">No voiceovers saved yet.</p>
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
