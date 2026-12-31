import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function FacultyPortalLoading() {
  return (
    <SpacemanLoader
      variant="fullscreen"
      label="Loading Faculty Workspace"
      sublabel="Preparing assigned courses and student insights..."
    />
  );
}

