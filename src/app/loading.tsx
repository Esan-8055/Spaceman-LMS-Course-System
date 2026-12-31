import { SpacemanLoader } from "@/components/shared/spaceman-loader";

export default function GlobalLoading() {
  return (
    <SpacemanLoader
      variant="fullscreen"
      label="Loading Spaceman Academy"
      sublabel="Preparing your CSIR-NET Life Sciences workspace..."
    />
  );
}

