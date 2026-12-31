import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function StudentPortalLoading() {
  return (
    <SpacemanLoader
      variant="fullscreen"
      label="Loading Student Portal"
      sublabel="Syncing courses, exams, and study telemetry..."
    />
  );
}

