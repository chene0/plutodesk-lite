"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createCourse, updateCourse, deleteCourse } from "@/app/actions/courses";
import type { Course } from "@/db/schema";
import { cn } from "@/lib/utils";

interface Props {
  courses: Course[];
}

export function Sidebar({ courses }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Inline add-course state
  const [adding, setAdding] = useState(false);
  const [addName, setAddName] = useState("");

  // Inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");

  function handleAdd() {
    if (!addName.trim()) return;
    const fd = new FormData();
    fd.set("name", addName.trim());
    startTransition(async () => {
      const course = await createCourse(fd);
      setAdding(false);
      setAddName("");
      router.push(`/courses/${course.id}`);
    });
  }

  function startRename(course: Course) {
    setRenamingId(course.id);
    setRenameName(course.name);
  }

  function handleRename(id: string) {
    if (!renameName.trim()) return;
    const fd = new FormData();
    fd.set("name", renameName.trim());
    startTransition(async () => {
      await updateCourse(id, fd);
      setRenamingId(null);
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteCourse(id);
      // If we were viewing that course, go home
      if (pathname === `/courses/${id}`) {
        router.push("/");
      }
    });
  }

  return (
    <aside className="flex h-full w-56 flex-col border-r bg-card">
      <div className="p-4 font-semibold tracking-tight text-lg border-b">
        PlutoDesk Lite
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {courses.map((course) => {
          const active = pathname === `/courses/${course.id}`;
          return (
            <div
              key={course.id}
              className={cn(
                "group flex items-center rounded-md text-sm",
                active ? "bg-accent text-accent-foreground" : "hover:bg-accent/50",
              )}
            >
              {renamingId === course.id ? (
                <Input
                  autoFocus
                  value={renameName}
                  onChange={(e) => setRenameName(e.target.value)}
                  onBlur={() => handleRename(course.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRename(course.id);
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  className="h-7 text-sm"
                />
              ) : (
                <>
                  <Link
                    href={`/courses/${course.id}`}
                    className="flex-1 truncate px-2 py-1.5"
                  >
                    {course.color && (
                      <span
                        className="mr-2 inline-block h-2 w-2 rounded-full"
                        style={{ background: course.color }}
                      />
                    )}
                    {course.name}
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className="mr-1 h-6 w-6 rounded opacity-0 group-hover:opacity-100 hover:bg-accent flex items-center justify-center"
                    >
                      <span className="sr-only">Options</span>
                      <svg
                        viewBox="0 0 16 16"
                        className="h-3.5 w-3.5 fill-current"
                        aria-hidden
                      >
                        <circle cx="2" cy="8" r="1.5" />
                        <circle cx="8" cy="8" r="1.5" />
                        <circle cx="14" cy="8" r="1.5" />
                      </svg>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-32">
                      <DropdownMenuItem onSelect={() => startRename(course)}>
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => handleDelete(course.id)}
                        className="text-destructive focus:text-destructive"
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t p-2">
        {adding ? (
          <div className="flex gap-1">
            <Input
              autoFocus
              placeholder="Course name"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") {
                  setAdding(false);
                  setAddName("");
                }
              }}
              className="h-7 text-sm"
            />
            <Button size="sm" onClick={handleAdd} disabled={isPending}>
              Add
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setAdding(true)}
          >
            + New Course
          </Button>
        )}
      </div>
    </aside>
  );
}
