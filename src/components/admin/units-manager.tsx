"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Loader2,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, UnitDTO } from "@/services/courses";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

interface UnitsManagerProps {
  courses: CourseDTO[];
  initialCourseId: string;
  initialUnits: UnitDTO[];
}

export function UnitsManager({
  courses,
  initialCourseId,
  initialUnits,
}: UnitsManagerProps) {
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId);
  const [units, setUnits] = useState<UnitDTO[]>(initialUnits);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [objectivesText, setObjectivesText] = useState("");
  const [unitNumber, setUnitNumber] = useState(1);
  const [order, setOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  async function loadUnits(courseId: string) {
    setLoadingUnits(true);
    try {
      const res = await fetch(
        `/api/admin/units?courseId=${encodeURIComponent(courseId)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { units: UnitDTO[] };
        setUnits(data.units);
      }
    } finally {
      setLoadingUnits(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setThumbnailUrl("");
    setObjectivesText("");
    setUnitNumber(units.length + 1);
    setOrder(units.length + 1);
    setIsPublished(true);
    setShowForm(false);
  }

  function openEdit(unit: UnitDTO) {
    setEditingId(unit.id);
    setTitle(unit.title);
    setDescription(unit.description);
    setThumbnailUrl(unit.thumbnailUrl);
    setObjectivesText(unit.objectives.join("\n"));
    setUnitNumber(unit.unitNumber);
    setOrder(unit.order);
    setIsPublished(unit.isPublished);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourseId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/units", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          courseId: selectedCourseId,
          unitNumber: Number(unitNumber) || 1,
          title,
          description,
          thumbnailUrl,
          objectivesText,
          order: Number(order) || 1,
          isPublished,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Unable to save unit.");
        return;
      }
      toast.success(editingId ? "Unit updated." : "Unit created.");
      resetForm();
      await loadUnits(selectedCourseId);
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= units.length) return;
    const reordered = [...units];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const orderedIds = reordered.map((u) => u.id);

    setUnits(
      reordered.map((u, idx) => ({ ...u, order: idx + 1, unitNumber: idx + 1 }))
    );

    const res = await fetch("/api/admin/units", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    });
    if (!res.ok) {
      toast.error("Could not save new unit order.");
      await loadUnits(selectedCourseId);
      return;
    }
    toast.success("Unit order updated.");
  }

  async function handleDelete(unit: UnitDTO) {
    if (!window.confirm(`Delete "${unit.title}"?`)) return;
    const res = await fetch(
      `/api/admin/units?id=${encodeURIComponent(unit.id)}&courseId=${encodeURIComponent(selectedCourseId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      toast.error("Could not delete unit.");
      return;
    }
    toast.success("Unit deleted.");
    await loadUnits(selectedCourseId);
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-6 w-6" />}
        title="Create a course first"
        description="Go to Courses to initialize CSIR-NET Life Sciences (14 editable unit slots) or create a custom course."
        action={
          <Link href="/admin/courses" className={cn(buttonVariants())}>
            Go to Courses
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5 sm:w-80">
          <Label htmlFor="select-course">Select course</Label>
          <select
            id="select-course"
            value={selectedCourseId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedCourseId(id);
              void loadUnits(id);
            }}
            className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2457D6]/20"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.unitCount} units)
              </option>
            ))}
          </select>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditingId(null);
            setUnitNumber(units.length + 1);
            setOrder(units.length + 1);
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Unit
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Unit" : "Add Unit"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="unit-number">Unit #</Label>
                  <Input
                    id="unit-number"
                    type="number"
                    min={1}
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5 md:col-span-3">
                  <Label htmlFor="unit-title">Official unit title</Label>
                  <Input
                    id="unit-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter the official syllabus unit title"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit-desc">Description</Label>
                <Textarea
                  id="unit-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Unit overview and exam weightage notes..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit-objectives">
                  Learning objectives (one per line)
                </Label>
                <Textarea
                  id="unit-objectives"
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  placeholder="Enter one objective per line..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit-thumb">Thumbnail URL (optional)</Label>
                <Input
                  id="unit-thumb"
                  type="url"
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#101A36]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2457D6]"
                />
                Published for students
              </label>

              <div className="flex gap-2.5 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingId ? "Update Unit" : "Save Unit"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {loadingUnits ? (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading units...
        </div>
      ) : units.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No units in this course yet"
          description="Click 'Add Unit' to enter your real syllabus units dynamically."
        />
      ) : (
        <div className="clay-well space-y-3 rounded-[28px] p-3.5 sm:p-4">
          {units.map((unit, idx) => (
            <div
              key={unit.id}
              className="clay-card rounded-[22px] p-4"
            >
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0F172A] text-white">
                    {unit.thumbnailUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={unit.thumbnailUrl}
                          alt={unit.title}
                          className="h-full w-full object-cover"
                        />
                      </>
                    ) : (
                      <span className="text-sm font-bold tracking-tight text-white/85">
                        {String(unit.unitNumber).padStart(2, "0")}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="clay-well rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#0F172A]">
                        Unit {String(unit.unitNumber).padStart(2, "0")}
                      </span>
                      <Badge variant={unit.isPublished ? "success" : "warning"}>
                        {unit.isPublished ? "Published" : "Draft"}
                      </Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {unit.lessonCount} lessons
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-bold tracking-tight text-[#0F172A]">
                      {unit.title}
                    </h3>
                    {unit.description ? (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {unit.description}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs italic text-slate-400">
                        No description entered yet — click Edit to add syllabus details.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    disabled={idx === 0}
                    aria-label="Move unit up"
                    onClick={() => handleMove(idx, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    disabled={idx === units.length - 1}
                    aria-label="Move unit down"
                    onClick={() => handleMove(idx, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  {selectedCourse ? (
                    <Link
                      href={`/admin/lessons?course=${encodeURIComponent(selectedCourse.token)}&unit=${encodeURIComponent(unit.token)}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#11151C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E2634]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Lessons
                    </Link>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => openEdit(unit)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => handleDelete(unit)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

