"use client";

import { useState } from "react";
import { CreditCard, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO } from "@/services/courses";
import type { AdminUserDTO } from "@/services/operations";
import type { SubscriptionDTO, SubscriptionPlanDTO } from "@/services/billing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrencyINR } from "@/lib/utils";

interface SubscriptionsManagerProps {
  initialPlans: SubscriptionPlanDTO[];
  initialSubscriptions: SubscriptionDTO[];
  courses: CourseDTO[];
  students: AdminUserDTO[];
}

export function SubscriptionsManager({
  initialPlans,
  initialSubscriptions,
  courses,
  students,
}: SubscriptionsManagerProps) {
  const [plans, setPlans] = useState<SubscriptionPlanDTO[]>(initialPlans);
  const [subs, setSubs] = useState<SubscriptionDTO[]>(initialSubscriptions);
  const [savingPlan, setSavingPlan] = useState(false);
  const [granting, setGranting] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceInRupees, setPriceInRupees] = useState(0);
  const [durationDays, setDurationDays] = useState(30);
  const [permissionsText, setPermissionsText] = useState("");
  const [includedCourseIds, setIncludedCourseIds] = useState<string[]>([]);

  const [grantUid, setGrantUid] = useState(students[0]?.uid ?? "");
  const [grantPlanId, setGrantPlanId] = useState(initialPlans[0]?.id ?? "");

  async function refresh() {
    const [pRes, sRes] = await Promise.all([
      fetch("/api/admin/plans"),
      fetch("/api/admin/subscriptions"),
    ]);
    if (pRes.ok) {
      const pd = (await pRes.json()) as { plans: SubscriptionPlanDTO[] };
      setPlans(pd.plans);
      if (!grantPlanId && pd.plans[0]) setGrantPlanId(pd.plans[0].id);
    }
    if (sRes.ok) {
      setSubs(((await sRes.json()) as { subscriptions: SubscriptionDTO[] }).subscriptions);
    }
  }

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const res = await fetch("/api/admin/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          priceInRupees: Number(priceInRupees),
          durationDays: Number(durationDays),
          permissionsText,
          includedCourseIds,
          isActive: true,
          order: plans.length + 1,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not create plan.");
        return;
      }
      toast.success("Subscription plan created.");
      setName("");
      setDescription("");
      setPriceInRupees(0);
      setPermissionsText("");
      setIncludedCourseIds([]);
      await refresh();
    } finally {
      setSavingPlan(false);
    }
  }

  async function deletePlan(id: string) {
    if (!window.confirm("Delete this subscription plan?")) return;
    const res = await fetch(`/api/admin/plans?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not delete plan.");
      return;
    }
    toast.success("Plan deleted.");
    await refresh();
  }

  async function grantManual(e: React.FormEvent) {
    e.preventDefault();
    if (!grantUid || !grantPlanId) return;
    setGranting(true);
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: grantUid, planId: grantPlanId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not grant subscription.");
        return;
      }
      toast.success("Subscription granted & course enrollments activated!");
      await refresh();
    } finally {
      setGranting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Plan Configurator */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-[#2457D6]" />
              Configure Subscription Plan (No Hardcoded Prices)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createPlan} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-1">
                  <Label htmlFor="pl-name">Plan name</Label>
                  <Input
                    id="pl-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Monthly / Annual"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pl-price">Price (INR ₹)</Label>
                  <Input
                    id="pl-price"
                    type="number"
                    min={0}
                    value={priceInRupees}
                    onChange={(e) => setPriceInRupees(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pl-days">Duration (days)</Label>
                  <Input
                    id="pl-days"
                    type="number"
                    min={1}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pl-desc">Description</Label>
                <Input
                  id="pl-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short plan summary"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pl-perms">Included permissions (one per line)</Label>
                <Textarea
                  id="pl-perms"
                  value={permissionsText}
                  onChange={(e) => setPermissionsText(e.target.value)}
                  placeholder={"All 14 video units\nFull mock test series\nPDF study notes"}
                />
              </div>

              {courses.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {courses.map((c) => {
                    const active = includedCourseIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setIncludedCourseIds((prev) =>
                            prev.includes(c.id)
                              ? prev.filter((id) => id !== c.id)
                              : [...prev, c.id]
                          )
                        }
                        className={`rounded-full border px-3 py-1 text-xs font-medium ${active
                            ? "border-[#2457D6] bg-[#ECF3FF] text-[#2457D6]"
                            : "border-[#DCE5F0] text-slate-600 hover:bg-[#F2F6FA]"
                          }`}
                      >
                        {c.title}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <Button type="submit" disabled={savingPlan}>
                {savingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save Plan
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Manual Cohort Grant */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Manual Cohort Grant</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={grantManual} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="gr-stu">Student</Label>
                <select
                  id="gr-stu"
                  value={grantUid}
                  onChange={(e) => setGrantUid(e.target.value)}
                  className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                >
                  {students.length === 0 ? (
                    <option value="">No students yet</option>
                  ) : (
                    students.map((s) => (
                      <option key={s.uid} value={s.uid}>
                        {s.displayName} ({s.email})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gr-plan">Plan</Label>
                <select
                  id="gr-plan"
                  value={grantPlanId}
                  onChange={(e) => setGrantPlanId(e.target.value)}
                  className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                >
                  {plans.length === 0 ? (
                    <option value="">Create a plan first</option>
                  ) : (
                    plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrencyINR(p.priceInPaise)})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <Button
                type="submit"
                variant="navy"
                className="w-full"
                disabled={granting || !grantUid || !grantPlanId}
              >
                {granting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Grant Subscription
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {plans.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No plans configured yet"
          description="Use the form above to add Monthly, 3-Month, 6-Month, or Annual plans."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <Card key={p.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant={p.isActive ? "success" : "neutral"}>
                  {p.isActive ? "Active" : "Inactive"}
                </Badge>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => void deletePlan(p.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="font-bold text-[#101A36]">{p.name}</p>
              <p className="text-lg font-bold text-[#2457D6]">
                {formatCurrencyINR(p.priceInPaise)} / {p.durationDays}d
              </p>
            </Card>
          ))}
        </div>
      )}

      {subs.length > 0 ? (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base">Recent Subscriptions ({subs.length})</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-y border-[#E3EAF2] bg-[#F2F6FA] uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">User UID</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {subs.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-mono">{s.uid}</td>
                    <td className="px-4 py-3 font-medium text-[#101A36]">{s.planName}</td>
                    <td className="px-4 py-3">{s.source}</td>
                    <td className="px-4 py-3">
                      <Badge variant={s.status === "active" ? "success" : "neutral"}>
                        {s.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

