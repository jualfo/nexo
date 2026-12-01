"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { CloudRain, Trees, Waves, Flame, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "rain" | "forest" | "stream" | "fire";
const SOUNDS: { id: Kind; label: string; icon: typeof CloudRain; color: "pink" | "brown" | "white"; filter: number }[] = [
  { id: "rain", label: "Lluvia suave", icon: CloudRain, color: "pink", filter: 4200 },
  { id: "forest", label: "Bosque", icon: Trees, color: "pink", filter: 1800 },
  { id: "stream", label: "Arroyo", icon: Waves, color: "white", filter: 2600 },
  { id: "fire", label: "Chimenea", icon: Flame, color: "brown", filter: 900 },
];

function noiseBuffer(ctx: AudioContext, color: "pink" | "brown" | "white") {
  const len = ctx.sampleRate * 4;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (color === "white") d[i] = w * 0.5;
    else if (color === "brown") {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.963 * b1 + w * 0.2965164;
      b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
    }
  }
  return buf;
}

export function Soundscapes() {
  const [playing, setPlaying] = useState<Kind | null>(null);
  const [volume, setVolume] = useState(0.5);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodes = useRef<{ src: AudioBufferSourceNode; gain: GainNode } | null>(null);

  const stop = () => {
    nodes.current?.src.stop();
    nodes.current = null;
  };

  const play = (s: (typeof SOUNDS)[number]) => {
    stop();
    if (playing === s.id) return setPlaying(null);
    const ctx = (ctxRef.current ??= new AudioContext());
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, s.color);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = s.filter;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    nodes.current = { src, gain };
    setPlaying(s.id);
  };

  useEffect(() => {
    if (nodes.current) nodes.current.gain.gain.value = volume;
  }, [volume]);
  useEffect(() => () => stop(), []);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SOUNDS.map((s) => {
          const on = playing === s.id;
          return (
            <button
              key={s.id}
              onClick={() => play(s)}
              aria-pressed={on}
              className={cn(
                "relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-colors",
                on ? "border-transparent bg-accent text-accent-foreground" : "bg-surface-2 hover:border-accent",
              )}
            >
              <s.icon className="h-6 w-6" />
              <div>
                <p className="font-medium">{s.label}</p>
                <p className={cn("text-xs", on ? "opacity-80" : "text-muted")}>{on ? "Sonando · toca para parar" : "Toca para reproducir"}</p>
              </div>
              {on && (
                <motion.span
                  className="absolute right-4 top-4 h-2 w-2 rounded-full bg-accent-foreground"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 1.6 }}
                />
              )}
            </button>
          );
        })}
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        <Volume2 className="h-4 w-4" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          className="flex-1 accent-[var(--accent)]"
          aria-label="Volumen"
        />
        <span className="w-10 text-right tabular-nums">{Math.round(volume * 100)}</span>
      </label>
    </div>
  );
}
