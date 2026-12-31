"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Loader2,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, LessonDTO, UnitDTO } from "@/services/courses";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { cn, formatDuration } from "@/lib/utils";

interface LessonsManagerProps {
  courses: CourseDTO[];
  initialCourseId: string;
  initialUnits: UnitDTO[];
  initialUnitId: string;
  initialLessons: LessonDTO[];
}

export function LessonsManager({
  courses,
  initialCourseId,
  initialUnits,
  initialUnitId,
  initialLessons,
}: LessonsManagerProps) {
  const [courseId, setCourseId] = useState(initialCourseId);
  const [units, setUnits] = useState<UnitDTO[]>(initialUnits);
  const [unitId, setUnitId] = useState(initialUnitId);
  const [lessons, setLessons] = useState<LessonDTO[]>(initialLessons);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [pdfNotesUrl, setPdfNotesUrl] = useState("");
  const [pdfNotesLabel, setPdfNotesLabel] = useState("Lecture Notes PDF");
  const [order, setOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);
  const [isPreview, setIsPreview] = useState(false);

  const visibleLessons = unitId
    ? lessons.filter((l) => l.unitId === unitId)
    : lessons;

  async function refreshCourseData(nextCourseId: string) {
    const [uRes, lRes] = await Promise.all([
      fetch(`/api/admin/units?courseId=${encodeURIComponent(nextCourseId)}`),
      fetch(`/api/admin/lessons?courseId=${encodeURIComponent(nextCourseId)}`),
    ]);
    if (uRes.ok) {
      const ud = (await uRes.json()) as { units: UnitDTO[] };
      setUnits(ud.units);
      if (!ud.units.some((u) => u.id === unitId)) {
        setUnitId(ud.units[0]?.id ?? "");
      }
    }
    if (lRes.ok) {
      const ld = (await lRes.json()) as { lessons: LessonDTO[] };
      setLessons(ld.lessons);
    }
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setYoutubeUrl("");
    setDurationMinutes(30);
    setPdfNotesUrl("");
    setPdfNotesLabel("Lecture Notes PDF");
    setOrder(visibleLessons.length + 1);
    setIsPublished(true);
    setIsPreview(false);
    setShowForm(false);
  }

  function openEdit(lesson: LessonDTO) {
    setEditingId(lesson.id);
    setUnitId(lesson.unitId);
    setTitle(lesson.title);
    setDescription(lesson.description);
    setYoutubeUrl(
      lesson.youtubeVideoId
        ? `https://www.youtube.com/watch?v=${lesson.youtubeVideoId}`
        : ""
    );
    setDurationMinutes(Math.round(lesson.durationSeconds / 60));
    setPdfNotesUrl(lesson.pdfAttachments[0]?.filePath ?? "");
    setPdfNotesLabel(lesson.pdfAttachments[0]?.label ?? "Lecture Notes PDF");
    setOrder(lesson.order);
    setIsPublished(lesson.isPublished);
    setIsPreview(lesson.isPreview);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !unitId) {
      toast.error("Please select both a course and a unit.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/lessons", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          courseId,
          unitId,
          title,
          description,
          youtubeUrl,
          durationMinutes: Number(durationMinutes) || 0,
          pdfNotesUrl,
          pdfNotesLabel,
          order: Number(order) || 1,
          isPublished,
          isPreview,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Unable to save lesson.");
        return;
      }
      toast.success(editingId ? "Lesson updated." : "Lesson created.");
      resetForm();
      await refreshCourseData(courseId);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(lesson: LessonDTO) {
    if (!window.confirm(`Delete lesson "${lesson.title}"?`)) return;
    const res = await fetch(
      `/api/admin/lessons?id=${encodeURIComponent(lesson.id)}&unitId=${encodeURIComponent(lesson.unitId)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      toast.error("Could not delete lesson.");
      return;
    }
    toast.success("Lesson deleted.");
    await refreshCourseData(courseId);
  }

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={<PlayCircle className="h-6 w-6" />}
        title="No courses available"
        description="Create a course and units before adding video lessons."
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
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:flex-1 md:max-w-2xl">
          <div className="space-y-1.5">
            <Label htmlFor="lesson-course">Course</Label>
            <select
              id="lesson-course"
              value={courseId}
              onChange={(e) => {
                const next = e.target.value;
                setCourseId(next);
                void refreshCourseData(next);
              }}
              className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lesson-unit">Unit</Label>
            <select
              id="lesson-unit"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value)}
              className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {String(u.unitNumber).padStart(2, "0")} — {u.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditingId(null);
            setOrder(visibleLessons.length + 1);
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Lesson
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Lesson" : "Create Lesson"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="space-y-1.5 md:col-span-3">
                  <Label htmlFor="lesson-title">Lesson title</Label>
                  <Input
                    id="lesson-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter lesson title"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-order">Order</Label>
                  <Input
                    id="lesson-order"
                    type="number"
                    min={1}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-desc">Description</Label>
                <Textarea
                  id="lesson-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key topics covered in this lesson..."
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="lesson-yt">YouTube video URL (or 11-char ID)</Label>
                  <Input
                    id="lesson-yt"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                  <p className="text-[11px] text-slate-500">
                    Set YouTube Studio visibility to <strong>Unlisted</strong> with{" "}
                    <strong>Allow embedding</strong> checked (never Public or Private). Paid student access is gated on the server.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-dur">Duration (minutes)</Label>
                  <Input
                    id="lesson-dur"
                    type="number"
                    min={0}
                    max={600}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-pdf-label">PDF notes label (optional)</Label>
                  <Input
                    id="lesson-pdf-label"
                    value={pdfNotesLabel}
                    onChange={(e) => setPdfNotesLabel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-pdf-url">PDF notes URL (optional)</Label>
                  <Input
                    id="lesson-pdf-url"
                    type="url"
                    value={pdfNotesUrl}
                    onChange={(e) => setPdfNotesUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2457D6]"
                  />
                  Published
                </label>
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={isPreview}
                    onChange={(e) => setIsPreview(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2457D6]"
                  />
                  Free preview lesson
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingId ? "Update Lesson" : "Save Lesson"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {visibleLessons.length === 0 ? (
        <EmptyState
          icon={<PlayCircle className="h-6 w-6" />}
          title="No lessons in this unit yet"
          description="Add YouTube video lessons with durations and optional PDF lecture notes."
        />
      ) : (
        <div className="space-y-3">
          {visibleLessons.map((lesson) => (
            <Card key={lesson.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#2457D6]">
                      Lesson {lesson.order}
                    </span>
                    <Badge variant={lesson.isPublished ? "success" : "warning"}>
                      {lesson.isPublished ? "Published" : "Draft"}
                    </Badge>
                    {lesson.isPreview ? <Badge>Free Preview</Badge> : null}
                    {lesson.durationSeconds > 0 ? (
                      <span className="text-xs text-slate-500">
                        {formatDuration(lesson.durationSeconds)}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[#101A36]">
                    {lesson.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {lesson.youtubeVideoId
                      ? `YouTube ID: ${lesson.youtubeVideoId}`
                      : "No video attached yet"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(lesson)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => handleDelete(lesson)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

