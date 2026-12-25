"use client";
// Copies a block of text (e.g., GD lines) to the clipboard.
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard can be blocked in some embeds – nothing else to do */
    }
  }
  return (
    <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded border border-line-2 px-2 py-1 text-xs text-muted hover:text-ink">
      {done ? <Check className="h-3.5 w-3.5 text-good" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? "Copied" : label}
    </button>
  );
}
