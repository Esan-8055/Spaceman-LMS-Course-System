import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function AdminPortalLoading() {
  return (
    <SpacemanLoader
      variant="fullscreen"
      label="Loading Admin Console"
      sublabel="Synchronizing platform management modules..."
    />
  );
}

