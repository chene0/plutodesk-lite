import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { courses } from "@/db/schema";

export default async function HomePage() {
  const [first] = await getDb()
    .select()
    .from(courses)
    .orderBy(courses.createdAt)
    .limit(1);

  if (first) {
    redirect(`/courses/${first.id}`);
  }

  return (
    <div className="flex h-full items-center justify-center">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold">No courses yet</h2>
        <p className="text-sm text-muted-foreground">
          Create your first course using the sidebar.
        </p>
      </div>
    </div>
  );
}
