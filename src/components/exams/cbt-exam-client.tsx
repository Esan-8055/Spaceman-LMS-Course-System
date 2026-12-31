"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  Loader2,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { StudentQuestionDTO } from "@/services/exams";
import type { StudentAnswerState } from "@/services/scoring";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CbtExamClientProps {
  attemptToken: string;
  examTitle: string;
  expiresAtMs: number;
  questions: StudentQuestionDTO[];
  initialAnswers: Record<string, StudentAnswerState>;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

type PaletteState =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked"
  | "answered_marked";

function getPaletteState(ans?: StudentAnswerState): PaletteState {
  if (!ans || !ans.visited) return "not_visited";
  const hasAnswer = ans.selectedOptionIds.length > 0;
  if (hasAnswer && ans.markedForReview) return "answered_marked";
  if (ans.markedForReview) return "marked";
  if (hasAnswer) return "answered";
  return "not_answered";
}

const PALETTE_STYLES: Record<PaletteState, string> = {
  not_visited: "bg-slate-100 text-slate-700 border-slate-200",
  not_answered: "bg-red-500 text-white border-red-600",
  answered: "bg-emerald-600 text-white border-emerald-700",
  marked: "bg-violet-600 text-white border-violet-700",
  answered_marked: "bg-indigo-700 text-white border-indigo-800 ring-2 ring-emerald-400",
};

export function CbtExamClient({
  attemptToken,
  examTitle,
  expiresAtMs,
  questions,
  initialAnswers,
}: CbtExamClientProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, StudentAnswerState>>(() => {
    const seeded = { ...initialAnswers };
    const firstId = questions[0]?.questionId;
    if (firstId && !seeded[firstId]) {
      seeded[firstId] = {
        selectedOptionIds: [],
        markedForReview: false,
        visited: true,
        timeSpentSeconds: 0,
      };
    }
    return seeded;
  });

  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const enteredAtRef = useRef<number>(0);
  const autoSubmittedRef = useRef(false);

  const currentQuestion = questions[currentIdx];

  const sectionKeys = useMemo(
    () => Array.from(new Set(questions.map((q) => q.sectionKey))),
    [questions]
  );

  const persistAnswer = useCallback(
    async (questionId: string, state: StudentAnswerState) => {
      setSaving(true);
      try {
        await fetch(
          `/api/exams/attempts/${encodeURIComponent(attemptToken)}/save`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId,
              selectedOptionIds: state.selectedOptionIds,
              markedForReview: state.markedForReview,
              visited: true,
              timeSpentSeconds: Math.round(state.timeSpentSeconds),
            }),
          }
        );
      } catch {
        // Retry happens on next interaction
      } finally {
        setSaving(false);
      }
    },
    [attemptToken]
  );

  const submitExam = useCallback(
    async (autoSubmitted: boolean) => {
      if (submitting || autoSubmittedRef.current) return;
      autoSubmittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await fetch(
          `/api/exams/attempts/${encodeURIComponent(attemptToken)}/submit`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ autoSubmitted }),
          }
        );
        const data = (await res.json()) as {
          error?: string;
          resultToken?: string;
        };
        if (!res.ok || !data.resultToken) {
          autoSubmittedRef.current = false;
          setSubmitting(false);
          toast.error(data.error || "Unable to submit examination.");
          return;
        }
        toast.success(
          autoSubmitted
            ? "Time expired — exam submitted automatically."
            : "Exam submitted successfully!"
        );
        router.push(`/results/${encodeURIComponent(data.resultToken)}`);
        router.refresh();
      } catch {
        autoSubmittedRef.current = false;
        setSubmitting(false);
        toast.error("Network error while submitting exam.");
      }
    },
    [attemptToken, router, submitting]
  );

  // Server-synced countdown timer + auto-submit
  useEffect(() => {
    enteredAtRef.current = Date.now();
    const tick = () => {
      const left = Math.max(0, expiresAtMs - Date.now());
      setRemainingMs(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        void submitExam(true);
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAtMs, submitExam]);

  const getElapsedSeconds = useCallback(() => {
    if (enteredAtRef.current === 0) return 0;
    return Math.max(0, (Date.now() - enteredAtRef.current) / 1000);
  }, []);

  const markEnteredNow = useCallback(() => {
    enteredAtRef.current = Date.now();
  }, []);

  function navigateTo(index: number) {
    if (index < 0 || index >= questions.length) return;
    const elapsed = getElapsedSeconds();
    markEnteredNow();

    const prevQ = questions[currentIdx];
    if (prevQ) {
      setAnswers((prev) => {
        const prevState = prev[prevQ.questionId] ?? {
          selectedOptionIds: [],
          markedForReview: false,
          visited: true,
          timeSpentSeconds: 0,
        };
        const updatedPrev = {
          ...prevState,
          visited: true,
          timeSpentSeconds: prevState.timeSpentSeconds + elapsed,
        };
        const nextQ = questions[index];
        const nextState = prev[nextQ.questionId] ?? {
          selectedOptionIds: [],
          markedForReview: false,
          visited: true,
          timeSpentSeconds: 0,
        };
        void persistAnswer(prevQ.questionId, updatedPrev);
        return {
          ...prev,
          [prevQ.questionId]: updatedPrev,
          [nextQ.questionId]: { ...nextState, visited: true },
        };
      });
    }
    setCurrentIdx(index);
  }

  function toggleOption(optionId: string) {
    if (!currentQuestion) return;
    const qId = currentQuestion.questionId;
    setAnswers((prev) => {
      const cur = prev[qId] ?? {
        selectedOptionIds: [],
        markedForReview: false,
        visited: true,
        timeSpentSeconds: 0,
      };
      const selectedOptionIds =
        currentQuestion.type === "single_mcq"
          ? [optionId]
          : cur.selectedOptionIds.includes(optionId)
            ? cur.selectedOptionIds.filter((id) => id !== optionId)
            : [...cur.selectedOptionIds, optionId];
      return {
        ...prev,
        [qId]: { ...cur, visited: true, selectedOptionIds },
      };
    });
  }

  function clearResponse() {
    if (!currentQuestion) return;
    const qId = currentQuestion.questionId;
    const updated: StudentAnswerState = {
      selectedOptionIds: [],
      markedForReview: answers[qId]?.markedForReview ?? false,
      visited: true,
      timeSpentSeconds: (answers[qId]?.timeSpentSeconds ?? 0) + getElapsedSeconds(),
    };
    markEnteredNow();
    setAnswers((prev) => ({ ...prev, [qId]: updated }));
    void persistAnswer(qId, updated);
  }

  function saveAndAdvance(markForReview: boolean) {
    if (!currentQuestion) return;
    const qId = currentQuestion.questionId;
    const updated: StudentAnswerState = {
      selectedOptionIds: answers[qId]?.selectedOptionIds ?? [],
      markedForReview: markForReview,
      visited: true,
      timeSpentSeconds: (answers[qId]?.timeSpentSeconds ?? 0) + getElapsedSeconds(),
    };
    markEnteredNow();
    setAnswers((prev) => {
      const nextMap = { ...prev, [qId]: updated };
      if (currentIdx < questions.length - 1) {
        const nq = questions[currentIdx + 1];
        nextMap[nq.questionId] = {
          ...(nextMap[nq.questionId] ?? {
            selectedOptionIds: [],
            markedForReview: false,
            visited: true,
            timeSpentSeconds: 0,
          }),
          visited: true,
        };
      }
      return nextMap;
    });
    void persistAnswer(qId, updated);
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    }
  }

  const stats = useMemo(() => {
    const counts = {
      answered: 0,
      not_answered: 0,
      marked: 0,
      answered_marked: 0,
      not_visited: 0,
    };
    questions.forEach((q) => {
      counts[getPaletteState(answers[q.questionId])] += 1;
    });
    return counts;
  }, [questions, answers]);

  const currentAnswer = currentQuestion
    ? answers[currentQuestion.questionId]
    : undefined;
  const lowTime = remainingMs < 5 * 60 * 1000;

  return (
    <div className="min-h-screen bg-[#FAF8F5] clay-canvas">
      {/* Fixed Exam Topbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 clay-navy text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/site-logos/favicon.svg"
              alt="Spaceman Academy"
              width={32}
              height={32}
              unoptimized
              className="h-8 w-8 shrink-0 rounded-lg"
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold sm:text-base">
                {examTitle}
              </h1>
              <p className="text-[11px] text-slate-300">
                {saving ? "Saving response..." : "Server-synced CBT session"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              aria-label="Open question palette"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 lg:hidden"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>
                {currentIdx + 1}/{questions.length}
              </span>
            </button>
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold sm:px-3 sm:text-sm",
                lowTime ? "bg-red-600 text-white" : "bg-white/10 text-white"
              )}
              aria-live="polite"
            >
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {formatTimer(remainingMs)}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="bg-[#2457D6] hover:bg-[#1D46B0]"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Submit</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Main Question Area */}
        <div className="space-y-4 lg:col-span-8">
          {/* Section Tabs */}
          {sectionKeys.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {sectionKeys.map((sk) => {
                const firstIndex = questions.findIndex((q) => q.sectionKey === sk);
                const active = currentQuestion?.sectionKey === sk;
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => navigateTo(firstIndex)}
                    className={cn(
                      "rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition-all",
                      active
                        ? "bg-[#2457D6] text-white shadow-[0_8px_18px_-6px_rgba(36,87,214,0.45),inset_0_1px_1px_rgba(255,255,255,0.3)]"
                        : "border border-[#E5DFD5] bg-[#FDFCFA] text-[#101A36] shadow-xs hover:bg-[#F4F0E8]"
                    )}
                  >
                    {sk === "general" ? "General" : `Part ${sk}`}
                  </button>
                );
              })}
            </div>
          ) : null}

          {currentQuestion ? (
            <Card className="p-5 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-[#EEF3FF] px-2.5 py-1 text-xs font-bold text-[#2457D6]">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {currentQuestion.sectionKey === "general"
                      ? "General"
                      : `Part ${currentQuestion.sectionKey}`}{" "}
                    ·{" "}
                    {currentQuestion.type === "multiple_mcq"
                      ? "Multiple Correct"
                      : "Single Correct"}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-600">
                  +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
                </span>
              </div>

              <p className="text-base leading-relaxed font-medium text-[#101A36] whitespace-pre-line">
                {currentQuestion.prompt}
              </p>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const selected =
                    currentAnswer?.selectedOptionIds.includes(opt.id) ?? false;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleOption(opt.id)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm transition-all",
                        selected
                          ? "border-[#2457D6] bg-[#EEF3FF] text-[#101A36] ring-1 ring-[#2457D6] shadow-[0_6px_16px_-8px_rgba(36,87,214,0.28)]"
                          : "border-[#E5DFD5] bg-[#FDFCFA] text-slate-700 hover:border-[#D7CFC2] hover:bg-[#F7F4EE]"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold",
                          selected
                            ? "border-[#2457D6] bg-[#2457D6] text-white"
                            : "border-slate-300 bg-slate-50 text-slate-600"
                        )}
                      >
                        {opt.id}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Bar (Sticky thumb bar on mobile, inline on lg+) */}
              <div className="sticky bottom-0 z-20 -mx-5 -mb-5 flex flex-col gap-2.5 border-t border-[#E3EAF2] bg-white/95 px-4 py-3 backdrop-blur-md sm:-mx-7 sm:-mb-7 sm:px-7 lg:static lg:mx-0 lg:mb-0 lg:flex-row lg:items-center lg:justify-between lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5 lg:backdrop-blur-none">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearResponse}
                    className="flex-1 sm:flex-initial"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => saveAndAdvance(true)}
                    className="flex-1 sm:flex-initial"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Review &amp; Next
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentIdx === 0}
                    onClick={() => navigateTo(currentIdx - 1)}
                    className="flex-1 lg:flex-initial"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => saveAndAdvance(false)}
                    className="flex-1 lg:flex-initial"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {currentIdx === questions.length - 1 ? "Save" : "Save & Next"}
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}
        </div>

        {/* Question Palette Sidebar */}
        <div className="lg:col-span-4">
          <Card className="sticky top-20 p-5 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[#101A36]">
                Question Palette
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded bg-emerald-600" />
                  Answered ({stats.answered})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded bg-red-500" />
                  Not Answered ({stats.not_answered})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded bg-violet-600" />
                  Review ({stats.marked})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded bg-indigo-700 ring-1 ring-emerald-400" />
                  Ans &amp; Review ({stats.answered_marked})
                </span>
                <span className="flex items-center gap-1.5 col-span-2">
                  <span className="h-4 w-4 rounded border border-slate-300 bg-slate-100" />
                  Not Visited ({stats.not_visited})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const state = getPaletteState(answers[q.questionId]);
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => navigateTo(idx)}
                    className={cn(
                      "flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition-transform",
                      PALETTE_STYLES[state],
                      active && "scale-105 ring-2 ring-[#2457D6] ring-offset-1"
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              className="w-full"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Final Submit Exam
            </Button>
          </Card>
        </div>
      </div>

      {/* Mobile Question Palette Drawer (< lg) */}
      {mobilePaletteOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#101A36]/55 backdrop-blur-xs sm:items-center sm:p-4 lg:hidden">
          <div className="w-full max-w-md rounded-t-3xl border border-[#E3EAF2] bg-white p-5 shadow-2xl sm:rounded-3xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#101A36]">
                Question Palette ({currentIdx + 1}/{questions.length})
              </h2>
              <button
                type="button"
                aria-label="Close question palette"
                onClick={() => setMobilePaletteOpen(false)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-[#F2F6FA] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
                Answered ({stats.answered})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-red-500" />
                Not Answered ({stats.not_answered})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-violet-600" />
                Review ({stats.marked})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-[#D8E2EE] bg-[#F2F6FA]" />
                Not Visited ({stats.not_visited})
              </span>
            </div>

            <div className="grid max-h-[45dvh] grid-cols-5 gap-2 overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const state = getPaletteState(answers[q.questionId]);
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => {
                      navigateTo(idx);
                      setMobilePaletteOpen(false);
                    }}
                    className={cn(
                      "flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-transform",
                      PALETTE_STYLES[state],
                      active && "ring-2 ring-[#2457D6] ring-offset-1"
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              className="w-full"
              onClick={() => {
                setMobilePaletteOpen(false);
                setConfirmOpen(true);
              }}
              disabled={submitting}
            >
              Final Submit Exam
            </Button>
          </div>
        </div>
      ) : null}

      {/* Submit Confirmation Modal */}
      {confirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101A36]/60 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-md p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#101A36]">
                Submit Examination?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Once submitted, your responses are locked permanently and scored
                on the server.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
                Answered: <strong>{stats.answered + stats.answered_marked}</strong>
              </div>
              <div className="rounded-xl bg-red-50 p-3 text-red-800">
                Not Answered: <strong>{stats.not_answered}</strong>
              </div>
              <div className="rounded-xl bg-violet-50 p-3 text-violet-800">
                Marked for Review: <strong>{stats.marked + stats.answered_marked}</strong>
              </div>
              <div className="rounded-xl bg-slate-100 p-3 text-slate-700">
                Not Visited: <strong>{stats.not_visited}</strong>
              </div>
            </div>

            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void submitExam(false)}
                disabled={submitting}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Confirm Submit
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

