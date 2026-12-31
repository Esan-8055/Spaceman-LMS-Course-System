"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  FileText,
  Loader2,
  Lock,
  PlayCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { LessonDTO, StudentUnitView } from "@/services/courses";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatDuration } from "@/lib/utils";

interface VideoLessonPlayerProps {
  courseToken: string;
  courseTitle: string;
  courseId: string;
  hasAccess: boolean;
  currentUnit: StudentUnitView;
  currentLesson: LessonDTO;
  units: StudentUnitView[];
  initialCompletedIds: string[];
  prevLesson: { token: string; title: string } | null;
  nextLesson: { token: string; title: string } | null;
  totalLessons: number;
}

export function VideoLessonPlayer({
  courseToken,
  courseTitle,
  courseId,
  hasAccess,
  currentUnit,
  currentLesson,
  units,
  initialCompletedIds,
  prevLesson,
  nextLesson,
  totalLessons,
}: VideoLessonPlayerProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [updating, setUpdating] = useState(false);

  const isLocked = !hasAccess && !currentLesson.isPreview;
  const isCompleted = completedIds.includes(currentLesson.id);
  const completionPercent =
    totalLessons > 0 ? Math.round((completedIds.length / totalLessons) * 100) : 0;

  async function toggleComplete() {
    const nextValue = !isCompleted;
    setUpdating(true);
    try {
      const res = await fetch("/api/progress/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          unitId: currentUnit.id,
          lessonId: currentLesson.id,
          completed: nextValue,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not update progress.");
        return;
      }
      setCompletedIds((prev) =>
        nextValue
          ? Array.from(new Set([...prev, currentLesson.id]))
          : prev.filter((id) => id !== currentLesson.id)
      );
      toast.success(nextValue ? "Lesson marked as completed!" : "Marked as incomplete.");
    } catch {
      toast.error("Network error while saving progress.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/courses/${encodeURIComponent(courseToken)}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#101A36]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {courseTitle}
        </Link>

        <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
          <span>
            {completedIds.length} / {totalLessons} completed ({completionPercent}%)
          </span>
          <div className="clay-track hidden h-2 w-28 overflow-hidden rounded-full sm:block">
            <div
              className="h-full rounded-full bg-[#2457D6] transition-all"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Player Column */}
        <div className="space-y-5 xl:col-span-8">
          <Card className="overflow-hidden">
            {isLocked ? (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-[#101A36] p-6 text-center text-white">
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-amber-300">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-base font-semibold">
                  Paid Subscription Required
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-300">
                  This video lecture and its study notes are reserved for
                  enrolled students with an active Spaceman Academy subscription.
                </p>
                <Link
                  href="/subscription"
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "mt-5 bg-[#2457D6] hover:bg-[#1D46B0]"
                  )}
                >
                  View Subscription Plans
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : currentLesson.youtubeVideoId ? (
              <div className="relative aspect-video w-full bg-[#101A36]">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(currentLesson.youtubeVideoId)}?rel=0&modestbranding=1`}
                  title={currentLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-[#101A36] p-6 text-center text-white">
                <PlayCircle className="mb-3 h-10 w-10 text-slate-400" />
                <p className="text-sm font-medium">No video attached yet</p>
                <p className="mt-1 text-xs text-slate-400">
                  Your instructor can attach a YouTube lecture from the Admin Console.
                </p>
              </div>
            )}

            <CardContent className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2457D6]">
                    Unit {String(currentUnit.unitNumber).padStart(2, "0")} ·{" "}
                    {currentUnit.title}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#101A36]">
                    {currentLesson.title}
                  </h2>
                </div>

                {isLocked ? (
                  <Link
                    href="/subscription"
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "w-full shrink-0 justify-center sm:w-auto"
                    )}
                  >
                    <Lock className="h-4 w-4" />
                    Unlock Course
                  </Link>
                ) : (
                  <Button
                    type="button"
                    variant={isCompleted ? "secondary" : "default"}
                    onClick={toggleComplete}
                    disabled={updating}
                    className="w-full shrink-0 justify-center sm:w-auto"
                  >
                    {updating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                    {isCompleted ? "Completed" : "Mark as Completed"}
                  </Button>
                )}
              </div>

              {currentLesson.description ? (
                <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                  {currentLesson.description}
                </p>
              ) : null}

              {currentLesson.pdfAttachments.length > 0 ? (
                <div className="clay-well rounded-2xl p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#101A36]">
                    Lesson Study Notes
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {currentLesson.pdfAttachments.map((att, idx) => (
                      <a
                        key={idx}
                        href={att.filePath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" })
                        )}
                      >
                        <FileText className="h-3.5 w-3.5 text-[#2457D6]" />
                        {att.label}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-2.5 border-t border-[#E3EAF2] pt-4 sm:flex-row sm:justify-between">
                {prevLesson ? (
                  <Link
                    href={`/courses/${encodeURIComponent(courseToken)}/lessons/${encodeURIComponent(prevLesson.token)}`}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "w-full justify-center sm:w-auto"
                    )}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous Lesson
                  </Link>
                ) : (
                  <span className="hidden sm:inline" />
                )}

                {nextLesson ? (
                  <Link
                    href={`/courses/${encodeURIComponent(courseToken)}/lessons/${encodeURIComponent(nextLesson.token)}`}
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "w-full justify-center sm:w-auto"
                    )}
                  >
                    Next Lesson
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>

              <p className="text-[11px] text-slate-400">
                Played via YouTube privacy-enhanced mode (youtube-nocookie.com).
                Embedded YouTube videos are not DRM download-protected.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Unit & Lesson Sidebar */}
        <div className="xl:col-span-4">
          <Card className="sticky top-20 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Course Syllabus</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {units.map((unit) => (
                <div key={unit.id} className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Unit {String(unit.unitNumber).padStart(2, "0")} — {unit.title}
                  </p>
                  {unit.lessons.length === 0 ? (
                    <p className="pl-2 text-xs italic text-slate-400">No lessons</p>
                  ) : (
                    unit.lessons.map((lesson) => {
                      const active = lesson.id === currentLesson.id;
                      const done = completedIds.includes(lesson.id);
                      const lessonLocked = !hasAccess && !lesson.isPreview;
                      return (
                        <Link
                          key={lesson.id}
                          href={`/courses/${encodeURIComponent(courseToken)}/lessons/${encodeURIComponent(lesson.token)}`}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs transition-colors",
                            active
                              ? "bg-[#ECF3FF] font-semibold text-[#2457D6] shadow-[0_4px_12px_-6px_rgba(36,87,214,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
                              : "text-slate-700 hover:bg-[#F2F6FA]"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {lessonLocked ? (
                              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            ) : done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            )}
                            <span className="truncate">{lesson.title}</span>
                          </span>
                          {lesson.durationSeconds > 0 ? (
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatDuration(lesson.durationSeconds)}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

