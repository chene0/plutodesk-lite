"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  value: File | null;
  onChange: (file: File | null) => void;
  /** Existing screenshot URL to show when no new file is selected */
  existingUrl?: string;
}

export function ScreenshotPaste({ value, onChange, existingUrl }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const zoneRef = useRef<HTMLDivElement>(null);

  // Generate local preview URL whenever file changes
  useEffect(() => {
    if (!value) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  // Listen for paste events on the document while this component is mounted
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      if (!e.clipboardData) return;
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            onChange(file);
            e.preventDefault();
          }
          break;
        }
      }
    }
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [onChange]);

  const displayUrl = preview ?? existingUrl ?? null;

  return (
    <div
      ref={zoneRef}
      className="relative rounded-md border-2 border-dashed border-muted-foreground/30 transition-colors hover:border-muted-foreground/60"
    >
      {displayUrl ? (
        <div className="relative group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt="Screenshot preview"
            className="max-h-48 w-full rounded-md object-contain"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute right-1 top-1 rounded-full bg-background/80 px-1.5 py-0.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ✕ Remove
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 py-6 text-sm text-muted-foreground">
          <span>Paste a screenshot here</span>
          <span className="text-xs">
            Copy an image then press{" "}
            <kbd className="rounded border px-1 font-mono text-xs">Ctrl+V</kbd>{" "}
            /{" "}
            <kbd className="rounded border px-1 font-mono text-xs">⌘V</kbd>
          </span>
        </div>
      )}
    </div>
  );
}
