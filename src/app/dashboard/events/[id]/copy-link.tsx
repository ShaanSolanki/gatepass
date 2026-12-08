"use client";
import { useEffect, useState } from "react";

export function CopyLink({ path, live }: { path: string; live: boolean }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = origin + path;
  return (
    <div className="pt-3">
      <div className="flex border border-ink">
        <input readOnly value={url} className="w-full min-w-0 bg-sheet px-3 py-2 font-mono text-[12px]" aria-label="Public link" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className="border-l border-ink px-3 font-mono text-[11px] uppercase hover:bg-ink hover:text-paper"
          onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-mute">{live ? "Anyone with this link can register." : "Works after you publish. Until then only you can see the preview."}</p>
    </div>
  );
}
