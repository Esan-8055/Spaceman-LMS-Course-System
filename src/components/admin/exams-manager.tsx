"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ClipboardCheck,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, UnitDTO } from "@/services/courses";
import type { AdminQuestionDTO, ExamDTO } from "@/services/exams";
import {
  CSIR_NET_SECTION_PRESET,
  type ExamSectionRule,
} from "@/lib/validations/exams";
import type { ExamType } from "@/types/lms";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

interface ExamsManagerProps {
  courses: CourseDTO[];
  initialUnits: UnitDTO[];
  initialQuestions: AdminQuestionDTO[];
  initialExams: ExamDTO[];
}

export function ExamsManager({
  courses,
  initialUnits,
  initialQuestions,
  initialExams,
}: ExamsManagerProps) {
  const [exams, setExams] = useState<ExamDTO[]>(initialExams);
  const [units, setUnits] = useState<UnitDTO[]>(initialUnits);
  const [questions, setQuestions] = useState<AdminQuestionDTO[]>(initialQuestions);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [unitId, setUnitId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [examType, setExamType] = useState<ExamType>("unit");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [useNegativeMarking, setUseNegativeMarking] = useState(true);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [instructions, setInstructions] = useState(
    "Read each question carefully. Use Save & Next to record your response. The exam submits automatically when the countdown timer expires."
  );
  const [showAnswersAfterSubmit, setShowAnswersAfterSubmit] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [sections, setSections] = useState<ExamSectionRule[]>([]);

  async function refreshExams() {
    const res = await fetch("/api/admin/exams");
    if (res.ok) {
      const data = (await res.json()) as { exams: ExamDTO[] };
      setExams(data.exams);
    }
  }

  async function onCourseChange(nextCourseId: string) {
    setCourseId(nextCourseId);
    setSelectedQuestionIds([]);
    const [uRes, qRes] = await Promise.all([
      fetch(`/api/admin/units?courseId=${encodeURIComponent(nextCourseId)}`),
      fetch(`/api/admin/questions?courseId=${encodeURIComponent(nextCourseId)}`),
    ]);
    if (uRes.ok) setUnits(((await uRes.json()) as { units: UnitDTO[] }).units);
    if (qRes.ok)
      setQuestions(((await qRes.json()) as { questions: AdminQuestionDTO[] }).questions);
  }

  function resetForm() {
    setEditingId(null);
    setUnitId("");
    setTitle("");
    setDescription("");
    setExamType("unit");
    setDurationMinutes(60);
    setUseNegativeMarking(true);
    setStartAt("");
    setEndAt("");
    setMaxAttempts(1);
    setShowAnswersAfterSubmit(true);
    setIsPublished(true);
    setSelectedQuestionIds([]);
    setSections([]);
    setShowForm(false);
  }

  function toLocalInputValue(iso: string | null): string {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      const off = d.getTimezoneOffset();
      return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
    } catch {
      return "";
    }
  }

  function openEdit(exam: ExamDTO) {
    setEditingId(exam.id);
    setCourseId(exam.courseId);
    setUnitId(exam.unitId);
    setTitle(exam.title);
    setDescription(exam.description);
    setExamType(exam.examType);
    setDurationMinutes(exam.durationMinutes);
    setUseNegativeMarking(exam.useNegativeMarking);
    setStartAt(toLocalInputValue(exam.startAtIso));
    setEndAt(toLocalInputValue(exam.endAtIso));
    setMaxAttempts(exam.maxAttempts);
    setInstructions(exam.instructions);
    setShowAnswersAfterSubmit(exam.showAnswersAfterSubmit);
    setIsPublished(exam.isPublished);
    setSelectedQuestionIds(exam.questionIds);
    setSections(exam.sections);
    setShowForm(true);
  }

  function toggleQuestion(qId: string) {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId) {
      toast.error("Please select a course.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          courseId,
          unitId,
          title,
          description,
          examType,
          durationMinutes: Number(durationMinutes) || 60,
          useNegativeMarking,
          startAt: startAt ? new Date(startAt).toISOString() : "",
          endAt: endAt ? new Date(endAt).toISOString() : "",
          maxAttempts: Number(maxAttempts) || 1,
          instructions,
          showAnswersAfterSubmit,
          isPublished,
          questionIds: selectedQuestionIds,
          sections,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Unable to save examination.");
        return;
      }
      toast.success(editingId ? "Examination updated." : "Examination created.");
      resetForm();
      await refreshExams();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(exam: ExamDTO) {
    if (!window.confirm(`Delete examination "${exam.title}"?`)) return;
    const res = await fetch(`/api/admin/exams?id=${encodeURIComponent(exam.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not delete examination.");
      return;
    }
    toast.success("Examination deleted.");
    await refreshExams();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#101A36]">
            Examinations ({exams.length})
          </h2>
          <p className="text-sm text-slate-600">
            Configure schedules, duration, negative marking, and CSIR-NET Part A/B/C rules.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Examination
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>{editingId ? "Edit Examination" : "Create Examination"}</CardTitle>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSections(CSIR_NET_SECTION_PRESET);
                setDurationMinutes(180);
                setUseNegativeMarking(true);
                setExamType("mock");
                toast.success("Applied CSIR-NET Life Sciences Part A/B/C rules (180 min).");
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Apply CSIR-NET Preset
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="ex-title">Exam title</Label>
                  <Input
                    id="ex-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Unit 01 Practice Test"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ex-type">Exam type</Label>
                  <select
                    id="ex-type"
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as ExamType)}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="daily">Daily Practice Test</option>
                    <option value="weekly">Weekly Test</option>
                    <option value="unit">Unit-Wise Test</option>
                    <option value="monthly">Monthly Examination</option>
                    <option value="pyq">PYQ Practice</option>
                    <option value="mock">Full-Length Mock Test</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ex-course">Course</Label>
                  <select
                    id="ex-course"
                    value={courseId}
                    onChange={(e) => void onCourseChange(e.target.value)}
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
                  <Label htmlFor="ex-unit">Unit (optional)</Label>
                  <select
                    id="ex-unit"
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="">All units / Full syllabus</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {String(u.unitNumber).padStart(2, "0")} — {u.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="ex-dur">Duration (min)</Label>
                  <Input
                    id="ex-dur"
                    type="number"
                    min={1}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ex-att">Max attempts</Label>
                  <Input
                    id="ex-att"
                    type="number"
                    min={1}
                    max={50}
                    value={maxAttempts}
                    onChange={(e) => setMaxAttempts(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ex-start">Start time (optional)</Label>
                  <Input
                    id="ex-start"
                    type="datetime-local"
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ex-end">End time (optional)</Label>
                  <Input
                    id="ex-end"
                    type="datetime-local"
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ex-desc">Description</Label>
                <Textarea
                  id="ex-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Overview of syllabus covered..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ex-inst">Instructions</Label>
                <Textarea
                  id="ex-inst"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={useNegativeMarking}
                    onChange={(e) => setUseNegativeMarking(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Enable negative marking
                </label>
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={showAnswersAfterSubmit}
                    onChange={(e) => setShowAnswersAfterSubmit(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Show answer key after submit
                </label>
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Published for students
                </label>
              </div>

              {/* Section Preset Indicator */}
              {sections.length > 0 ? (
                <div className="rounded-xl border border-[#2457D6]/20 bg-[#EEF3FF] p-3 text-xs text-[#101A36]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      CSIR-NET Section Attempt Caps Active
                    </span>
                    <button
                      type="button"
                      onClick={() => setSections([])}
                      className="text-[#2457D6] underline"
                    >
                      Clear caps
                    </button>
                  </div>
                  <p className="mt-1 text-slate-700">
                    {sections
                      .map(
                        (s) =>
                          `Part ${s.key}: max ${s.maxAttemptCount}Q (+${s.marksPerQuestion}/-${s.negativeMarksPerQuestion})`
                      )
                      .join(" · ")}
                  </p>
                </div>
              ) : null}

              {/* Question Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>
                    Select Questions ({selectedQuestionIds.length} selected)
                  </Label>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuestionIds(
                        selectedQuestionIds.length === questions.length
                          ? []
                          : questions.map((q) => q.id)
                      )
                    }
                    className="text-xs font-medium text-[#2457D6] hover:underline"
                  >
                    {selectedQuestionIds.length === questions.length
                      ? "Deselect all"
                      : "Select all"}
                  </button>
                </div>

                {questions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                    No questions exist for this course yet. Add questions in{" "}
                    <Link href="/admin/questions" className="text-[#2457D6] underline">
                      Question Bank
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2.5">
                    {questions.map((q) => {
                      const checked = selectedQuestionIds.includes(q.id);
                      return (
                        <label
                          key={q.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-2.5 rounded-lg p-2 text-xs transition-colors",
                            checked ? "bg-[#EEF3FF]" : "hover:bg-slate-50"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleQuestion(q.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold text-[#2457D6]">
                              Part {q.examPart}
                            </span>{" "}
                            <span className="text-[#101A36] line-clamp-1">
                              {q.prompt}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingId ? "Update Examination" : "Create Examination"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {exams.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="No examinations created yet"
          description="Create daily tests, weekly tests, unit-wise quizzes, PYQs, or full-length CSIR-NET mock exams."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {exams.map((exam) => (
            <Card key={exam.id} className="flex flex-col">
              <CardHeader className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      exam.statusLabel === "live"
                        ? "success"
                        : exam.statusLabel === "upcoming"
                          ? "default"
                          : exam.statusLabel === "ended"
                            ? "neutral"
                            : "warning"
                    }
                  >
                    {exam.statusLabel === "live"
                      ? "Live"
                      : exam.statusLabel === "upcoming"
                        ? "Upcoming"
                        : exam.statusLabel === "ended"
                          ? "Ended"
                          : "Draft"}
                  </Badge>
                  <Badge variant="neutral">{exam.examType.toUpperCase()}</Badge>
                </div>
                <CardTitle>{exam.title}</CardTitle>
                <p className="text-xs text-slate-600">
                  {exam.totalQuestions} questions · {exam.totalMarks} marks ·{" "}
                  {exam.durationMinutes} min · Max {exam.maxAttempts} attempt(s)
                </p>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-0">
                <Link
                  href={`/exams/${encodeURIComponent(exam.token)}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(exam)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleDelete(exam)}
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

