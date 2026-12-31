"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function StartExamButton({
  examToken,
  disabled,
  label = "Start Examination",
}: {
  examToken: string;
  disabled?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  async function handleStart() {
    setStarting(true);
    try {
      const res = await fetch(
        `/api/exams/${encodeURIComponent(examToken)}/start`,
        { method: "POST" }
      );
      const data = (await res.json()) as {
        error?: string;
        attemptToken?: string;
        resumed?: boolean;
      };
      if (!res.ok || !data.attemptToken) {
        toast.error(data.error || "Could not start examination.");
        return;
      }
      if (data.resumed) {
        toast.info("Resuming your active attempt.");
      }
      router.push(`/exams/attempt/${encodeURIComponent(data.attemptToken)}`);
    } catch {
      toast.error("Network error while starting examination.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <Button
      type="button"
      size="lg"
      disabled={disabled || starting}
      onClick={handleStart}
    >
      {starting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <PlayCircle className="h-4 w-4" />
      )}
      {label}
    </Button>
  );
}

