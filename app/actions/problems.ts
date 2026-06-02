"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { problems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { z } from "zod";

async function requireAuth() {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");
  return session;
}

const problemSchema = z.object({
  courseId: z.string().min(1),
  identifier: z.string().min(1).max(120),
  source: z.string().max(200).optional(),
  category: z.string().max(80).optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).optional(),
  notes: z.string().optional(),
  screenshotKey: z.string().optional(),
  status: z.enum(["needs_review", "reviewed"]).default("needs_review"),
  practicedAt: z.string().optional(), // ISO string from client
});

export async function createProblem(data: unknown) {
  await requireAuth();
  const parsed = problemSchema.parse(data);
  const [problem] = await getDb()
    .insert(problems)
    .values({
      ...parsed,
      practicedAt: parsed.practicedAt ? new Date(parsed.practicedAt) : null,
    })
    .returning();
  revalidatePath(`/courses/${parsed.courseId}`);
  return problem;
}

export async function updateProblem(id: string, data: unknown) {
  await requireAuth();
  // courseId not updatable; pull from DB shape
  const parsed = problemSchema.omit({ courseId: true }).parse(data);
  const [problem] = await getDb()
    .update(problems)
    .set({
      ...parsed,
      practicedAt: parsed.practicedAt ? new Date(parsed.practicedAt) : null,
    })
    .where(eq(problems.id, id))
    .returning();
  revalidatePath(`/courses/${problem.courseId}`);
  return problem;
}

export async function deleteProblem(id: string, courseId: string) {
  await requireAuth();
  await getDb().delete(problems).where(eq(problems.id, id));
  revalidatePath(`/courses/${courseId}`);
}

export async function toggleStatus(id: string, courseId: string) {
  await requireAuth();
  const [current] = await getDb()
    .select({ status: problems.status })
    .from(problems)
    .where(eq(problems.id, id));
  if (!current) throw new Error("Problem not found");
  const next =
    current.status === "needs_review" ? "reviewed" : "needs_review";
  await getDb().update(problems).set({ status: next }).where(eq(problems.id, id));
  revalidatePath(`/courses/${courseId}`);
}

export async function incrementSuccess(id: string, courseId: string) {
  await requireAuth();
  const [current] = await getDb()
    .select({ successCount: problems.successCount })
    .from(problems)
    .where(eq(problems.id, id));
  if (!current) throw new Error("Problem not found");
  await getDb()
    .update(problems)
    .set({ successCount: current.successCount + 1 })
    .where(eq(problems.id, id));
  revalidatePath(`/courses/${courseId}`);
}
