import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { courses, problems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ProblemTable } from "@/components/problem-table";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function CoursePage({ params }: Props) {
  const { id } = await params;

  const [course] = await getDb()
    .select()
    .from(courses)
    .where(eq(courses.id, id))
    .limit(1);

  if (!course) notFound();

  const problemList = await getDb()
    .select()
    .from(problems)
    .where(eq(problems.courseId, id))
    .orderBy(problems.createdAt);

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex items-center gap-2">
        {course.color && (
          <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ background: course.color }}
          />
        )}
        <h1 className="text-2xl font-semibold">{course.name}</h1>
        <span className="ml-2 text-sm text-muted-foreground">
          {problemList.length} problem{problemList.length !== 1 ? "s" : ""}
        </span>
      </div>

      <ProblemTable problems={problemList} courseId={id} />
    </div>
  );
}
