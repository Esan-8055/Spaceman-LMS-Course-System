"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Database,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, LessonDTO, UnitDTO } from "@/services/courses";
import type { AdminQuestionDTO } from "@/services/exams";
import type { ExamPart, QuestionType } from "@/types/lms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

interface QuestionsManagerProps {
  courses: CourseDTO[];
  initialCourseId: string;
  initialUnits: UnitDTO[];
  initialLessons: LessonDTO[];
  initialQuestions: AdminQuestionDTO[];
}

const DEFAULT_OPTIONS = [
  { id: "A", text: "" },
  { id: "B", text: "" },
  { id: "C", text: "" },
  { id: "D", text: "" },
];

export function QuestionsManager({
  courses,
  initialCourseId,
  initialUnits,
  initialLessons,
  initialQuestions,
}: QuestionsManagerProps) {
  const [courseId, setCourseId] = useState(initialCourseId);
  const [units, setUnits] = useState<UnitDTO[]>(initialUnits);
  const [lessons, setLessons] = useState<LessonDTO[]>(initialLessons);
  const [questions, setQuestions] = useState<AdminQuestionDTO[]>(initialQuestions);
  const [filterPart, setFilterPart] = useState<string>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [unitId, setUnitId] = useState("");
  const [topicTag, setTopicTag] = useState("");
  const [examPart, setExamPart] = useState<ExamPart>("B");
  const [type, setType] = useState<QuestionType>("single_mcq");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [correctOptionIds, setCorrectOptionIds] = useState<string[]>(["A"]);
  const [explanation, setExplanation] = useState("");
  const [referenceLessonId, setReferenceLessonId] = useState("");
  const [defaultMarks, setDefaultMarks] = useState(2);
  const [defaultNegativeMarks, setDefaultNegativeMarks] = useState(0.5);
  const [isPyq, setIsPyq] = useState(false);
  const [pyqYear, setPyqYear] = useState<string>("");

  async function refreshCourse(nextCourseId: string) {
    const [qRes, uRes, lRes] = await Promise.all([
      fetch(`/api/admin/questions?courseId=${encodeURIComponent(nextCourseId)}`),
      fetch(`/api/admin/units?courseId=${encodeURIComponent(nextCourseId)}`),
      fetch(`/api/admin/lessons?courseId=${encodeURIComponent(nextCourseId)}`),
    ]);
    if (qRes.ok) {
      const qd = (await qRes.json()) as { questions: AdminQuestionDTO[] };
      setQuestions(qd.questions);
    }
    if (uRes.ok) {
      const ud = (await uRes.json()) as { units: UnitDTO[] };
      setUnits(ud.units);
    }
    if (lRes.ok) {
      const ld = (await lRes.json()) as { lessons: LessonDTO[] };
      setLessons(ld.lessons);
    }
  }

  function resetForm() {
    setEditingId(null);
    setUnitId("");
    setTopicTag("");
    setExamPart("B");
    setType("single_mcq");
    setDifficulty("medium");
    setPrompt("");
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o, text: "" })));
    setCorrectOptionIds(["A"]);
    setExplanation("");
    setReferenceLessonId("");
    setDefaultMarks(2);
    setDefaultNegativeMarks(0.5);
    setIsPyq(false);
    setPyqYear("");
    setShowForm(false);
  }

  function openEdit(q: AdminQuestionDTO) {
    setEditingId(q.id);
    setUnitId(q.unitId);
    setTopicTag(q.topicTag);
    setExamPart(q.examPart);
    setType(q.type);
    setDifficulty(q.difficulty);
    setPrompt(q.prompt);
    setOptions(q.options.length >= 2 ? q.options.map((o) => ({ ...o })) : DEFAULT_OPTIONS);
    setCorrectOptionIds(q.correctOptionIds.length > 0 ? q.correctOptionIds : ["A"]);
    setExplanation(q.explanation);
    setReferenceLessonId(q.referenceLessonId);
    setDefaultMarks(q.defaultMarks);
    setDefaultNegativeMarks(q.defaultNegativeMarks);
    setIsPyq(q.isPyq);
    setPyqYear(q.pyqYear ? String(q.pyqYear) : "");
    setShowForm(true);
  }

  function toggleCorrect(optId: string) {
    if (type === "single_mcq") {
      setCorrectOptionIds([optId]);
      return;
    }
    setCorrectOptionIds((prev) =>
      prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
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
      const res = await fetch("/api/admin/questions", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          courseId,
          unitId,
          topicTag,
          examPart,
          type,
          difficulty,
          prompt,
          options: options.filter((o) => o.text.trim().length > 0),
          correctOptionIds,
          explanation,
          referenceLessonId,
          defaultMarks: Number(defaultMarks),
          defaultNegativeMarks: Number(defaultNegativeMarks),
          isPyq,
          pyqYear: isPyq && pyqYear ? Number(pyqYear) : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Unable to save question.");
        return;
      }
      toast.success(editingId ? "Question updated." : "Question saved securely (keys isolated).");
      resetForm();
      await refreshCourse(courseId);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(q: AdminQuestionDTO) {
    if (!window.confirm("Delete this question and its server-only answer key?")) return;
    const res = await fetch(`/api/admin/questions?id=${encodeURIComponent(q.id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not delete question.");
      return;
    }
    toast.success("Question deleted.");
    await refreshCourse(courseId);
  }

  const filtered =
    filterPart === "all"
      ? questions
      : questions.filter((q) => q.examPart === filterPart);

  const unitMap = new Map(units.map((u) => [u.id, `Unit ${String(u.unitNumber).padStart(2, "0")}: ${u.title}`]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:flex-1 md:max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="qb-course">Course</Label>
            <select
              id="qb-course"
              value={courseId}
              onChange={(e) => {
                const next = e.target.value;
                setCourseId(next);
                void refreshCourse(next);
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
            <Label htmlFor="qb-part">Filter by part</Label>
            <select
              id="qb-part"
              value={filterPart}
              onChange={(e) => setFilterPart(e.target.value)}
              className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
            >
              <option value="all">All parts ({questions.length})</option>
              <option value="A">Part A</option>
              <option value="B">Part B</option>
              <option value="C">Part C</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Question
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Question" : "Add Question"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="q-type">Type</Label>
                  <select
                    id="q-type"
                    value={type}
                    onChange={(e) => {
                      const next = e.target.value as QuestionType;
                      setType(next);
                      if (next === "single_mcq" && correctOptionIds.length > 1) {
                        setCorrectOptionIds([correctOptionIds[0]]);
                      }
                    }}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="single_mcq">Single Correct MCQ</option>
                    <option value="multiple_mcq">Multiple Correct MCQ</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="q-part">Exam Part</Label>
                  <select
                    id="q-part"
                    value={examPart}
                    onChange={(e) => {
                      const part = e.target.value as ExamPart;
                      setExamPart(part);
                      if (part === "C") {
                        setDefaultMarks(4);
                        setDefaultNegativeMarks(1);
                      } else {
                        setDefaultMarks(2);
                        setDefaultNegativeMarks(0.5);
                      }
                    }}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="A">Part A (General Aptitude)</option>
                    <option value="B">Part B (Subject Concepts)</option>
                    <option value="C">Part C (Analytical)</option>
                    <option value="general">General</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="q-unit">Unit</Label>
                  <select
                    id="q-unit"
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="">Unassigned / General</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {String(u.unitNumber).padStart(2, "0")} — {u.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="q-diff">Difficulty</Label>
                  <select
                    id="q-diff"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as "easy" | "medium" | "hard")
                    }
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q-prompt">Question prompt</Label>
                <Textarea
                  id="q-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter the full question text..."
                  required
                />
              </div>

              <div className="space-y-2.5">
                <Label>
                  Options (check correct{" "}
                  {type === "single_mcq" ? "option" : "options"} — stored strictly
                  server-side in questionKeys)
                </Label>
                {options.map((opt, idx) => {
                  const isCorrect = correctOptionIds.includes(opt.id);
                  return (
                    <div key={opt.id} className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleCorrect(opt.id)}
                        aria-label={`Mark option ${opt.id} as correct`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                          isCorrect
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_4px_10px_-4px_rgba(5,150,105,0.45)]"
                            : "border-[#DCE5F0] bg-white text-slate-600 hover:border-emerald-400 hover:bg-[#F2F6FA]"
                        }`}
                      >
                        {opt.id}
                      </button>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOptions((prev) =>
                            prev.map((o, i) => (i === idx ? { ...o, text: val } : o))
                          );
                        }}
                        placeholder={`Option ${opt.id} text`}
                        required={idx < 2}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="q-topic">Topic tag</Label>
                  <Input
                    id="q-topic"
                    value={topicTag}
                    onChange={(e) => setTopicTag(e.target.value)}
                    placeholder="e.g. Enzyme Kinetics"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="q-marks">Default marks</Label>
                  <Input
                    id="q-marks"
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={defaultMarks}
                    onChange={(e) => setDefaultMarks(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="q-neg">Negative marks</Label>
                  <Input
                    id="q-neg"
                    type="number"
                    step="0.25"
                    min="0"
                    value={defaultNegativeMarks}
                    onChange={(e) => setDefaultNegativeMarks(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="q-lesson">Remediation lesson (optional)</Label>
                  <select
                    id="q-lesson"
                    value={referenceLessonId}
                    onChange={(e) => setReferenceLessonId(e.target.value)}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="">None</option>
                    {lessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q-exp">Explanation (shown only after submit if enabled)</Label>
                <Textarea
                  id="q-exp"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Step-by-step concept explanation..."
                />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-[#101A36]">
                  <input
                    type="checkbox"
                    checked={isPyq}
                    onChange={(e) => setIsPyq(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2457D6]"
                  />
                  Previous Year Question (PYQ)
                </label>
                {isPyq ? (
                  <Input
                    type="number"
                    placeholder="Year (e.g. 2024)"
                    value={pyqYear}
                    onChange={(e) => setPyqYear(e.target.value)}
                    className="w-36"
                  />
                ) : null}
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingId ? "Update Question" : "Save Question"}
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Database className="h-6 w-6" />}
          title="No questions in bank yet"
          description="Add single-correct or multiple-correct MCQs. Correct answers and explanations are automatically isolated in server-only questionKeys."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => (
            <Card key={q.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="navy">Part {q.examPart}</Badge>
                    <Badge variant="default">
                      {q.type === "multiple_mcq" ? "Multiple Correct" : "Single Correct"}
                    </Badge>
                    <Badge variant="neutral">
                      +{q.defaultMarks} / -{q.defaultNegativeMarks}
                    </Badge>
                    {q.isPyq && q.pyqYear ? (
                      <Badge variant="warning">PYQ {q.pyqYear}</Badge>
                    ) : null}
                    <span className="text-xs text-slate-500">
                      {unitMap.get(q.unitId) ?? "General"}
                      {q.topicTag ? ` · ${q.topicTag}` : ""}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#101A36] line-clamp-2">
                    {q.prompt}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Server Key: {q.correctOptionIds.join(", ")}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(q)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => handleDelete(q)}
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

