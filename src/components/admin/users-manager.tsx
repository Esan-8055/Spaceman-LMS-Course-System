"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Search, ShieldBan, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO } from "@/services/courses";
import type { AdminUserDTO } from "@/services/operations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/shared/empty-state";

interface UsersManagerProps {
  mode: "student" | "faculty";
  initialUsers: AdminUserDTO[];
  courses: CourseDTO[];
}

export function UsersManager({ mode, initialUsers, courses }: UsersManagerProps) {
  const [users, setUsers] = useState<AdminUserDTO[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [assignedCourseIds, setAssignedCourseIds] = useState<string[]>([]);

  async function refresh() {
    const res = await fetch(`/api/admin/users?role=${mode}`);
    if (res.ok) {
      const data = (await res.json()) as { users: AdminUserDTO[] };
      setUsers(data.users);
    }
  }

  async function handleCreateFaculty(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          email,
          phone,
          password,
          assignedCourseIds,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not create faculty account.");
        return;
      }
      toast.success("Faculty account created securely.");
      setDisplayName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setAssignedCourseIds([]);
      setShowCreate(false);
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(u: AdminUserDTO) {
    const next = u.status === "active" ? "suspended" : "active";
    if (
      next === "suspended" &&
      !window.confirm(`Suspend account for ${u.displayName} (${u.email})?`)
    ) {
      return;
    }
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: u.uid, status: next }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      toast.error(data.error || "Could not update account status.");
      return;
    }
    toast.success(`Account ${next === "active" ? "reactivated" : "suspended"}.`);
    await refresh();
  }

  async function toggleFacultyCourse(u: AdminUserDTO, courseId: string) {
    const nextCourses = u.assignedCourseIds.includes(courseId)
      ? u.assignedCourseIds.filter((id) => id !== courseId)
      : [...u.assignedCourseIds, courseId];
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: u.uid, assignedCourseIds: nextCourses }),
    });
    if (!res.ok) {
      toast.error("Could not update course assignment.");
      return;
    }
    toast.success("Faculty course assignment updated.");
    await refresh();
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${mode}s by name or email...`}
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "suspended")
            }
            className="clay-select h-10 rounded-2xl px-3 text-sm text-[#101A36]"
          >
            <option value="all">All statuses ({users.length})</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {mode === "faculty" ? (
          <Button type="button" onClick={() => setShowCreate((v) => !v)}>
            <Plus className="h-4 w-4" />
            Add Faculty
          </Button>
        ) : null}
      </div>

      {mode === "faculty" && showCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Faculty Account</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateFaculty} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fac-name">Full name</Label>
                  <Input
                    id="fac-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fac-email">Email</Label>
                  <Input
                    id="fac-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fac-phone">Phone (optional)</Label>
                  <Input
                    id="fac-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fac-pass">Temporary password</Label>
                  <Input
                    id="fac-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number"
                    required
                  />
                </div>
              </div>

              {courses.length > 0 ? (
                <div className="space-y-2">
                  <Label>Assign Courses</Label>
                  <div className="flex flex-wrap gap-2">
                    {courses.map((c) => {
                      const active = assignedCourseIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setAssignedCourseIds((prev) =>
                              prev.includes(c.id)
                                ? prev.filter((id) => id !== c.id)
                                : [...prev, c.id]
                            )
                          }
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${active
                              ? "border-[#2457D6] bg-[#ECF3FF] text-[#2457D6]"
                              : "border-[#DCE5F0] bg-white text-slate-600 hover:bg-[#F2F6FA]"
                            }`}
                        >
                          {c.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="flex gap-2">
                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Create Faculty Account
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={`No ${mode} accounts found`}
          description={
            mode === "student"
              ? "Students will appear here once they register on Spaceman Academy."
              : "Click 'Add Faculty' to create an authorized instructor account."
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E3EAF2] bg-[#F2F6FA] text-xs font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Name &amp; Email</th>
                  <th className="px-4 py-3">Status</th>
                  {mode === "student" ? (
                    <th className="px-4 py-3">XP / Streak</th>
                  ) : (
                    <th className="px-4 py-3">Assigned Courses</th>
                  )}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3EAF2]">
                {filtered.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#F4F8FC] transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#101A36]">
                        {u.displayName}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={u.status === "active" ? "success" : "danger"}
                      >
                        {u.status}
                      </Badge>
                    </td>
                    {mode === "student" ? (
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {u.totalXp} XP · {u.streakCount}d streak
                      </td>
                    ) : (
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {courses.length === 0 ? (
                            <span className="text-xs text-slate-400">
                              No courses yet
                            </span>
                          ) : (
                            courses.map((c) => {
                              const assigned = u.assignedCourseIds.includes(c.id);
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => void toggleFacultyCourse(u, c.id)}
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors ${assigned
                                      ? "border-[#2457D6] bg-[#ECF3FF] text-[#2457D6]"
                                      : "border-[#DCE5F0] bg-white text-slate-500 hover:text-[#0F172A]"
                                    }`}
                                >
                                  {c.title}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </td>
                    )}
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant={u.status === "active" ? "outline" : "secondary"}
                        size="sm"
                        onClick={() => void toggleStatus(u)}
                      >
                        {u.status === "active" ? (
                          <>
                            <ShieldBan className="h-3.5 w-3.5" />
                            Suspend
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Activate
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

