import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function AuthPortalLoading() {
  return (
    <SpacemanLoader
      variant="fullscreen"
      label="Preparing Authentication"
      sublabel="Verifying secure Spaceman Academy access..."
    />
  );
}

