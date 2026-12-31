import { Suspense } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requirePageUser } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/permissions";
import { decryptRouteToken } from "@/lib/security/route-token";
import { getStudentCourseDetail, type LessonDTO } from "@/services/courses";
import { AppShell } from "@/components/layout/app-shell";
import { LogoutButton } from "@/components/shared/logout-button";
import { EmptyState } from "@/components/shared/empty-state";
import { VideoLessonPlayer } from "@/components/courses/video-lesson-player";
import { buttonVariants } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

async function LessonPlayerContent({
  params,
}: {
  params: Promise<{ token: string; lessonToken: string }>;
}) {
  const { token, lessonToken } = await params;
  const user = await requirePageUser();
  const isStaff = user.role === "super_admin" || user.role === "faculty";

  const coursePayload = decryptRouteToken<{ type: string; id: string }>(token);
  const lessonPayload = decryptRouteToken<{
    type: string;
    id: string;
    courseId?: string;
  }>(lessonToken);

  if (
    !coursePayload ||
    coursePayload.type !== "course" ||
    !lessonPayload ||
    lessonPayload.type !== "lesson" ||
    lessonPayload.courseId !== coursePayload.id
  ) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Lesson Unavailable"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-amber-600" />}
          title="Invalid or expired encrypted lesson link"
          description="Please open the lesson again from your course syllabus."
          action={
            <Link href="/courses" className={cn(buttonVariants())}>
              Back to Courses
            </Link>
          }
        />
      </AppShell>
    );
  }

  const detail = await getStudentCourseDetail(
    user.uid,
    coursePayload.id,
    isStaff
  );
  if (!detail) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Course Not Found"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Course not found"
          description="This course may have been unpublished or removed."
          action={
            <Link href="/courses" className={cn(buttonVariants())}>
              Back to Courses
            </Link>
          }
        />
      </AppShell>
    );
  }

  // Flatten ordered lessons across units for Previous/Next buttons
  const orderedLessons: LessonDTO[] = [];
  const allCompletedIds: string[] = [];
  let currentUnit = null;
  let currentLesson = null;

  for (const unit of detail.units) {
    allCompletedIds.push(...unit.completedLessonIds);
    for (const lesson of unit.lessons) {
      orderedLessons.push(lesson);
      if (lesson.id === lessonPayload.id) {
        currentUnit = unit;
        currentLesson = lesson;
      }
    }
  }

  if (!currentUnit || !currentLesson) {
    return (
      <AppShell
        roleLabel={getRoleLabel(user.role)}
        items={STUDENT_NAV_ITEMS}
        title="Lesson Not Found"
        headerAction={<LogoutButton redirectTo="/login" />}
      >
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6" />}
          title="Lesson not found"
          description="This lesson may have been removed or unpublished."
          action={
            <Link
              href={`/courses/${encodeURIComponent(token)}`}
              className={cn(buttonVariants())}
            >
              Back to Course
            </Link>
          }
        />
      </AppShell>
    );
  }

  const currentIdx = orderedLessons.findIndex((l) => l.id === currentLesson.id);
  const prevLesson =
    currentIdx > 0
      ? {
          token: orderedLessons[currentIdx - 1].token,
          title: orderedLessons[currentIdx - 1].title,
        }
      : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < orderedLessons.length - 1
      ? {
          token: orderedLessons[currentIdx + 1].token,
          title: orderedLessons[currentIdx + 1].title,
        }
      : null;

  return (
    <AppShell
      roleLabel={getRoleLabel(user.role)}
      items={STUDENT_NAV_ITEMS}
      title={currentLesson.title}
      subtitle={`${detail.course.title} · Unit ${String(currentUnit.unitNumber).padStart(2, "0")}`}
      headerAction={<LogoutButton redirectTo="/login" />}
    >
      <VideoLessonPlayer
        courseToken={token}
        courseTitle={detail.course.title}
        courseId={detail.course.id}
        hasAccess={detail.hasAccess}
        currentUnit={currentUnit}
        currentLesson={currentLesson}
        units={detail.units}
        initialCompletedIds={Array.from(new Set(allCompletedIds))}
        prevLesson={prevLesson}
        nextLesson={nextLesson}
        totalLessons={detail.totalLessons}
      />
    </AppShell>
  );
}

export default function LessonPlayerPage({
  params,
}: {
  params: Promise<{ token: string; lessonToken: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><DashboardSkeleton /></div>}>
      <LessonPlayerContent params={params} />
    </Suspense>
  );
}

