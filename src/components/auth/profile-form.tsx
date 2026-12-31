"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/validations/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProfileFormProps {
  initialDisplayName: string;
  initialEmail: string;
  initialPhone: string;
  initialDailyGoalMinutes: number;
  roleLabel: string;
}

export function ProfileForm({
  initialDisplayName,
  initialEmail,
  initialPhone,
  initialDailyGoalMinutes,
  roleLabel,
}: ProfileFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      displayName: initialDisplayName,
      phone: initialPhone,
      dailyGoalMinutes: initialDailyGoalMinutes,
    },
  });

  async function onSubmit(values: ProfileUpdateInput) {
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not update profile.");
        return;
      }

      toast.success("Profile updated successfully.");
    } catch {
      toast.error("Network error while updating profile.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 max-w-xl" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="profile-email">Email address</Label>
        <Input id="profile-email" type="email" value={initialEmail} disabled />
        <p className="text-xs text-slate-500">
          Your email and role ({roleLabel}) are managed securely on the server.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-name">Full name</Label>
        <Input
          id="profile-name"
          type="text"
          {...register("displayName")}
        />
        {errors.displayName ? (
          <p className="text-xs text-red-600">{errors.displayName.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-phone">Phone number</Label>
        <Input
          id="profile-phone"
          type="tel"
          placeholder="+91 98765 43210"
          {...register("phone")}
        />
        {errors.phone ? (
          <p className="text-xs text-red-600">{errors.phone.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-goal">Daily learning goal (minutes)</Label>
        <Input
          id="profile-goal"
          type="number"
          min={10}
          max={480}
          {...register("dailyGoalMinutes", { valueAsNumber: true })}
        />
        {errors.dailyGoalMinutes ? (
          <p className="text-xs text-red-600">
            {errors.dailyGoalMinutes.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        Save changes
      </Button>
    </form>
  );
}

