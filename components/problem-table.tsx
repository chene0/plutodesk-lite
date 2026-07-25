"use client";

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import { useState, useTransition, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProblemModal } from "@/components/problem-modal";
import { ProblemPreviewModal } from "@/components/problem-preview-modal";
import { toggleStatus, incrementSuccess, deleteProblem } from "@/app/actions/problems";
import type { Problem } from "@/db/schema";
import { cn } from "@/lib/utils";

const col = createColumnHelper<Problem>();

interface Props {
  problems: Problem[];
  courseId: string;
}

const difficultyColor: Record<string, string> = {
  Easy: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  Medium:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  Hard: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export function ProblemTable({ problems: initialProblems, courseId }: Props) {
  const [editOpen, setEditOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState<Problem | undefined>();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [, startTransition] = useTransition();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        openAdd();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function openAdd() {
    setSelectedProblem(undefined);
    setPreviewOpen(false);
    setEditOpen(true);
  }

  function openPreview(problem: Problem) {
    setSelectedProblem(problem);
    setEditOpen(false);
    setPreviewOpen(true);
  }

  function openEdit(problem: Problem) {
    setSelectedProblem(problem);
    setPreviewOpen(false);
    setEditOpen(true);
  }

  const columns = [
    col.accessor("identifier", {
      header: "Identifier",
      cell: (info) => (
        <button
          className="font-medium text-left hover:underline"
          onClick={() => openPreview(info.row.original)}
        >
          {info.getValue()}
        </button>
      ),
    }),
    col.accessor("source", {
      header: "Source",
      cell: (info) => info.getValue() ?? "—",
    }),
    col.accessor("category", {
      header: "Category",
      cell: (info) => info.getValue() ?? "—",
    }),
    col.accessor("difficulty", {
      header: "Difficulty",
      cell: (info) => {
        const v = info.getValue();
        if (!v) return "—";
        return (
          <Badge className={cn("text-xs font-medium", difficultyColor[v])}>
            {v}
          </Badge>
        );
      },
    }),
    col.accessor("status", {
      header: "Status",
      cell: (info) => {
        const p = info.row.original;
        const isReviewed = p.status === "reviewed";
        return (
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-6 px-2 text-xs",
              isReviewed
                ? "text-green-700 hover:text-green-700"
                : "text-amber-600 hover:text-amber-600",
            )}
            onClick={() =>
              startTransition(() => toggleStatus(p.id, courseId))
            }
          >
            {isReviewed ? "✓ Reviewed" : "⚠ Needs Review"}
          </Button>
        );
      },
    }),
    col.accessor("successCount", {
      header: "✓",
      cell: (info) => {
        const p = info.row.original;
        return (
          <button
            className="flex items-center gap-1 text-sm tabular-nums hover:text-green-600"
            onClick={() =>
              startTransition(() => incrementSuccess(p.id, courseId))
            }
            title="Increment success count"
          >
            <span>{p.successCount}</span>
            <span className="text-xs text-muted-foreground">+</span>
          </button>
        );
      },
    }),
    col.accessor("practicedAt", {
      header: "Practiced",
      cell: (info) => {
        const v = info.getValue();
        return v ? new Date(v).toLocaleDateString() : "—";
      },
    }),
    col.display({
      id: "actions",
      header: "",
      cell: (info) => {
        const p = info.row.original;
        return (
          <div className="flex gap-1 justify-end">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={() => openEdit(p)}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-destructive hover:text-destructive"
              onClick={() =>
                startTransition(() => deleteProblem(p.id, courseId))
              }
            >
              Del
            </Button>
          </div>
        );
      },
    }),
  ];

  const table = useReactTable({
    data: initialProblems,
    columns,
    state: { sorting, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2">
        <Input
          placeholder="Search…"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          className="h-8 max-w-xs text-sm"
        />
        <Button size="sm" onClick={openAdd}>
          + Add Problem
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-x-auto">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="h-10 px-3 text-left align-middle font-medium text-muted-foreground whitespace-nowrap"
                    onClick={header.column.getToggleSortingHandler()}
                    style={{ cursor: header.column.getCanSort() ? "pointer" : "default" }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                    {header.column.getIsSorted() === "asc"
                      ? " ↑"
                      : header.column.getIsSorted() === "desc"
                        ? " ↓"
                        : ""}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  No problems yet. Click &quot;+ Add Problem&quot; or press{" "}
                  <kbd className="rounded border px-1 font-mono text-xs">
                    Ctrl+K
                  </kbd>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b transition-colors hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ProblemPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        problem={selectedProblem ?? null}
        onEdit={openEdit}
      />

      <ProblemModal
        open={editOpen}
        onOpenChange={setEditOpen}
        courseId={courseId}
        problem={selectedProblem}
      />
    </div>
  );
}
