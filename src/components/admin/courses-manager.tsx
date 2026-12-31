"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ExternalLink,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO } from "@/services/courses";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

interface CoursesManagerProps {
  initialCourses: CourseDTO[];
}

export function CoursesManager({ initialCourses }: CoursesManagerProps) {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseDTO[]>(initialCourses);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(false);

  const [title, setTitle] = useState("");
  const [examCategory, setExamCategory] = useState("CSIR-NET Life Sciences");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [order, setOrder] = useState(1);
  const [isPublished, setIsPublished] = useState(true);

  async function refreshCourses() {
    const res = await fetch("/api/admin/courses");
    if (res.ok) {
      const data = (await res.json()) as { courses: CourseDTO[] };
      setCourses(data.courses);
    }
    router.refresh();
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setExamCategory("CSIR-NET Life Sciences");
    setDescription("");
    setThumbnailUrl("");
    setOrder(courses.length + 1);
    setIsPublished(true);
    setShowForm(false);
  }

  function openEdit(course: CourseDTO) {
    setEditingId(course.id);
    setTitle(course.title);
    setExamCategory(course.examCategory);
    setDescription(course.description);
    setThumbnailUrl(course.thumbnailUrl);
    setOrder(course.order);
    setIsPublished(course.isPublished);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        title,
        examCategory,
        description,
        thumbnailUrl,
        order: Number(order) || 1,
        isPublished,
      };
      const res = await fetch("/api/admin/courses", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Failed to save course.");
        return;
      }
      toast.success(editingId ? "Course updated." : "Course created.");
      resetForm();
      await refreshCourses();
    } finally {
      setSaving(false);
    }
  }

  async function handleBootstrapCsir() {
    setBootstrapping(true);
    try {
      const res = await fetch("/api/admin/courses/bootstrap-csir", {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not initialize course.");
        return;
      }
      toast.success("CSIR-NET Life Sciences initialized with 14 editable unit slots!");
      await refreshCourses();
    } finally {
      setBootstrapping(false);
    }
  }

  async function handleDelete(course: CourseDTO) {
    const confirmed = window.confirm(
      `Delete course "${course.title}"? This removes the course record.`
    );
    if (!confirmed) return;

    const res = await fetch(`/api/admin/courses?id=${encodeURIComponent(course.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      toast.error(data.error || "Unable to delete course.");
      return;
    }
    toast.success("Course deleted.");
    await refreshCourses();
  }

  const hasCsirCourse = courses.some(
    (c) => c.slug === "csir-net-life-sciences"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#101A36]">
            Courses ({courses.length})
          </h2>
          <p className="text-sm text-slate-600">
            Create and manage exam preparation courses and their syllabus structure.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!hasCsirCourse ? (
            <Button
              type="button"
              variant="secondary"
              onClick={handleBootstrapCsir}
              disabled={bootstrapping}
            >
              {bootstrapping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Init CSIR-NET (14 Units)
            </Button>
          ) : null}
          <Button
            type="button"
            onClick={() => {
              if (showForm && !editingId) {
                resetForm();
              } else {
                setEditingId(null);
                setOrder(courses.length + 1);
                setShowForm(true);
              }
            }}
          >
            <Plus className="h-4 w-4" />
            Add Course
          </Button>
        </div>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Course" : "Create New Course"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="course-title">Course title</Label>
                  <Input
                    id="course-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. CSIR-NET Life Sciences"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="course-category">Exam category</Label>
                  <Input
                    id="course-category"
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="course-desc">Description</Label>
                <Textarea
                  id="course-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what this course covers..."
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="course-thumb">Thumbnail URL (optional)</Label>
                  <Input
                    id="course-thumb"
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="course-order">Display order</Label>
                  <Input
                    id="course-order"
                    type="number"
                    min={1}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#101A36]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2457D6]"
                />
                Publish course immediately for students
              </label>

              <div className="flex gap-2.5 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingId ? "Update Course" : "Create Course"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses created yet"
          description="Use 'Init CSIR-NET (14 Units)' to create the CSIR-NET Life Sciences course shell with 14 editable unit slots (without invented syllabus titles), or add a custom course manually."
          action={
            <Button onClick={handleBootstrapCsir} disabled={bootstrapping}>
              {bootstrapping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Initialize CSIR-NET Life Sciences
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <Card key={course.id} className="flex flex-col">
              <CardHeader className="flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant={course.isPublished ? "success" : "warning"}>
                    {course.isPublished ? "Published" : "Draft"}
                  </Badge>
                  <span className="text-xs font-medium text-slate-500">
                    {course.unitCount} units
                  </span>
                </div>
                <CardTitle>{course.title}</CardTitle>
                <p className="text-xs font-medium text-[#2457D6]">
                  {course.examCategory}
                </p>
                <p className="text-sm text-slate-600 line-clamp-2">
                  {course.description}
                </p>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-0">
                <Link
                  href={`/admin/units?course=${encodeURIComponent(course.token)}`}
                  className={cn(buttonVariants({ variant: "default", size: "sm" }))}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Manage Units
                </Link>
                <Link
                  href={`/courses/${encodeURIComponent(course.token)}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(course)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleDelete(course)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

