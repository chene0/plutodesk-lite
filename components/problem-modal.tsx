"use client";

import { useEffect, useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScreenshotPaste } from "@/components/screenshot-paste";
import { createProblem, updateProblem } from "@/app/actions/problems";
import type { Problem } from "@/db/schema";
import { R2_PUBLIC_URL } from "@/lib/r2-public";

const formSchema = z.object({
  identifier: z.string().min(1, "Required"),
  source: z.string().optional(),
  category: z.string().optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).optional(),
  notes: z.string().optional(),
  status: z.enum(["needs_review", "reviewed"]),
  practicedAt: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  problem?: Problem; // if set → edit mode
  onSuccess?: () => void;
}

export function ProblemModal({
  open,
  onOpenChange,
  courseId,
  problem,
  onSuccess,
}: Props) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      identifier: "",
      source: "",
      category: "",
      difficulty: undefined,
      notes: "",
      status: "needs_review",
      practicedAt: "",
    },
  });

  // Screenshot file lives outside react-hook-form (binary, not serialisable)
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);

  // Populate form when editing
  useEffect(() => {
    if (problem) {
      reset({
        identifier: problem.identifier,
        source: problem.source ?? "",
        category: problem.category ?? "",
        difficulty: problem.difficulty ?? undefined,
        notes: problem.notes ?? "",
        status: problem.status,
        practicedAt: problem.practicedAt
          ? new Date(problem.practicedAt).toISOString().slice(0, 10)
          : "",
      });
    } else {
      reset({
        identifier: "",
        source: "",
        category: "",
        difficulty: undefined,
        notes: "",
        status: "needs_review",
        practicedAt: "",
      });
    }
    setScreenshotFile(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem, open]);

  // Cmd/Ctrl+N keybind (guarded: skip when inside an input/textarea)
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "n") {
        const tag = (document.activeElement as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        onOpenChange(true);
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onOpenChange]);

  const handleScreenshotChange = useCallback((file: File | null) => {
    setScreenshotFile(file);
  }, []);

  async function uploadScreenshot(file: File): Promise<string> {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: file.name, contentType: file.type }),
    });
    if (!res.ok) throw new Error("Failed to get upload URL");
    const { url, key } = await res.json();
    const put = await fetch(url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
    });
    if (!put.ok) throw new Error("Upload to R2 failed");
    return key;
  }

  const onSubmit = async (values: FormValues) => {
    let screenshotKey = problem?.screenshotKey ?? undefined;

    if (screenshotFile) {
      screenshotKey = await uploadScreenshot(screenshotFile);
    }

    const payload = {
      ...values,
      courseId,
      screenshotKey,
      difficulty: values.difficulty ?? undefined,
      practicedAt: values.practicedAt || undefined,
    };

    if (problem) {
      await updateProblem(problem.id, payload);
    } else {
      await createProblem(payload);
    }

    onOpenChange(false);
    onSuccess?.();
  };

  const difficulty = watch("difficulty");
  const status = watch("status");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {problem ? "Edit Problem" : "Add Problem"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Identifier */}
          <div className="space-y-1">
            <Label htmlFor="identifier">Identifier *</Label>
            <Input
              id="identifier"
              placeholder="e.g. Pset 3 Q2"
              {...register("identifier")}
            />
            {errors.identifier && (
              <p className="text-xs text-destructive">{errors.identifier.message}</p>
            )}
          </div>

          {/* Source */}
          <div className="space-y-1">
            <Label htmlFor="source">Source</Label>
            <Input
              id="source"
              placeholder="e.g. LeetCode 142"
              {...register("source")}
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g. Dynamic Programming"
              {...register("category")}
            />
          </div>

          {/* Difficulty + Status side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Difficulty</Label>
              <Select
                value={difficulty ?? ""}
                onValueChange={(v) =>
                  setValue(
                    "difficulty",
                    v as "Easy" | "Medium" | "Hard" | undefined,
                    { shouldValidate: true },
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) =>
                  setValue("status", v as "needs_review" | "reviewed", {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="needs_review">Needs Review</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Practiced at */}
          <div className="space-y-1">
            <Label htmlFor="practicedAt">Practiced At</Label>
            <Input id="practicedAt" type="date" {...register("practicedAt")} />
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="What went wrong? Key insight?"
              rows={4}
              {...register("notes")}
            />
          </div>

          {/* Screenshot */}
          <div className="space-y-1">
            <Label>Screenshot</Label>
            <ScreenshotPaste
              value={screenshotFile}
              onChange={handleScreenshotChange}
              existingUrl={
                problem?.screenshotKey
                  ? `${R2_PUBLIC_URL}/${problem.screenshotKey}`
                  : undefined
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : problem ? "Save Changes" : "Add Problem"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
