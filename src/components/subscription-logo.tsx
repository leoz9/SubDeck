"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: "size-8 rounded-xl text-[10px]",
  md: "size-11 rounded-[1rem] text-xs",
  lg: "size-14 rounded-[1.25rem] text-sm"
} as const;

const palettes = [
  ["#f97316", "#ec4899"],
  ["#06b6d4", "#2563eb"],
  ["#22c55e", "#14b8a6"],
  ["#a855f7", "#6366f1"],
  ["#f59e0b", "#ef4444"],
  ["#0f172a", "#64748b"]
] as const;

function normalizeUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value.includes("://") ? value : `https://${value}`);
  } catch {
    return null;
  }
}

function hashName(value: string) {
  return Array.from(value).reduce((hash, character) => {
    return (hash * 31 + character.charCodeAt(0)) >>> 0;
  }, 0);
}

function getInitials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }

  return name.trim().slice(0, 2).toUpperCase() || "S";
}

function getLogoSources(websiteUrl: string | null) {
  const url = normalizeUrl(websiteUrl);

  if (!url) {
    return [];
  }

  const hostname = url.hostname.replace(/^www\./, "");
  const origin = `https://${url.hostname}`;

  return [
    `${origin}/favicon.ico`,
    `https://icons.duckduckgo.com/ip3/${hostname}.ico`,
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`
  ];
}

export function SubscriptionLogo({
  name,
  websiteUrl,
  size = "md",
  className
}: {
  name: string;
  websiteUrl: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const sources = useMemo(() => getLogoSources(websiteUrl), [websiteUrl]);
  const [sourceIndex, setSourceIndex] = useState(0);
  const palette = palettes[hashName(name) % palettes.length];
  const currentSource = sources[sourceIndex];

  useEffect(() => {
    setSourceIndex(0);
  }, [sources]);

  return (
    <div
      className={cn(
        "relative isolate flex shrink-0 items-center justify-center overflow-hidden border border-white/65 bg-white/55 font-semibold text-white shadow-[0_12px_32px_-20px_rgb(15_23_42_/_0.8)] backdrop-blur-2xl dark:border-white/10 dark:bg-white/10",
        sizeClasses[size],
        className
      )}
      style={
        {
          "--logo-start": palette[0],
          "--logo-end": palette[1]
        } as CSSProperties
      }
      title={name}
    >
      <span className="absolute inset-0 bg-[linear-gradient(135deg,var(--logo-start),var(--logo-end))] opacity-90" />
      {currentSource ? (
        <img
          src={currentSource}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="relative z-10 size-full rounded-[inherit] bg-white/80 object-contain p-1.5 dark:bg-white/85"
          onError={() => setSourceIndex((index) => index + 1)}
        />
      ) : (
        <span className="relative z-10 drop-shadow-sm">{getInitials(name)}</span>
      )}
      <span className="pointer-events-none absolute inset-x-1 top-1 h-1/3 rounded-full bg-white/55 blur-[7px]" />
    </div>
  );
}
