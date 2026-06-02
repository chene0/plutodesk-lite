"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { courses } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { z } from "zod";

async function requireAuth() {
  const session = await auth();
  if (!session) throw new Error("Unauthorized");
  return session;
}

const courseSchema = z.object({
  name: z.string().min(1).max(80),
  color: z.string().optional(),
});

export async function createCourse(formData: FormData) {
  await requireAuth();
  const parsed = courseSchema.parse({
    name: formData.get("name"),
    color: formData.get("color") ?? undefined,
  });
  const [course] = await getDb().insert(courses).values(parsed).returning();
  revalidatePath("/");
  return course;
}

export async function updateCourse(id: string, formData: FormData) {
  await requireAuth();
  const parsed = courseSchema.parse({
    name: formData.get("name"),
    color: formData.get("color") ?? undefined,
  });
  await getDb().update(courses).set(parsed).where(eq(courses.id, id));
  revalidatePath("/");
  revalidatePath(`/courses/${id}`);
}

export async function deleteCourse(id: string) {
  await requireAuth();
  await getDb().delete(courses).where(eq(courses.id, id));
  revalidatePath("/");
}
