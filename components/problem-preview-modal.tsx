"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Problem } from "@/db/schema";
import { R2_PUBLIC_URL } from "@/lib/r2-public";
import { CheckIcon, CopyIcon } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  problem: Problem | null;
  onEdit: (problem: Problem) => void;
}

export function ProblemPreviewModal({
  open,
  onOpenChange,
  problem,
  onEdit,
}: Props) {
  const [copied, setCopied] = useState(false);

  if (!problem) return null;

  const screenshotUrl = problem.screenshotKey
    ? `${R2_PUBLIC_URL}/${problem.screenshotKey}`
    : null;
  const source = problem.source?.trim() ?? "";

  async function copySource() {
    if (!source) return;
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Fallback: select the input so the user can copy manually
      const input = document.getElementById(
        "preview-source",
      ) as HTMLInputElement | null;
      input?.select();
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setCopied(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{problem.identifier}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {screenshotUrl ? (
            <div className="overflow-hidden rounded-md bg-muted/40 ring-1 ring-foreground/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={screenshotUrl}
                alt={`Screenshot for ${problem.identifier}`}
                className="max-h-[60vh] w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center rounded-md bg-muted/40 text-sm text-muted-foreground ring-1 ring-foreground/10">
              No screenshot stored
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="preview-source">Source</Label>
            <div className="flex gap-2">
              <Input
                id="preview-source"
                readOnly
                value={source || "—"}
                className="font-mono text-sm"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={copySource}
                disabled={!source}
                title="Copy source"
                aria-label="Copy source"
              >
                {copied ? (
                  <CheckIcon className="size-4" />
                ) : (
                  <CopyIcon className="size-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={() => onEdit(problem)}>Edit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
