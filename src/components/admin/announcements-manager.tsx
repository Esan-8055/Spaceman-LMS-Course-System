"use client";

import { useState } from "react";
import { Loader2, Megaphone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AnnouncementDTO } from "@/services/operations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

export function AnnouncementsManager({
  initialItems,
}: {
  initialItems: AnnouncementDTO[];
}) {
  const [items, setItems] = useState<AnnouncementDTO[]>(initialItems);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<"normal" | "high">("normal");
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  async function refresh() {
    const res = await fetch("/api/admin/announcements");
    if (res.ok) {
      setItems(((await res.json()) as { announcements: AnnouncementDTO[] }).announcements);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, priority, pinned }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not publish announcement.");
        return;
      }
      toast.success("Announcement published to student dashboards.");
      setTitle("");
      setBody("");
      setPriority("normal");
      setPinned(false);
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this announcement?")) return;
    const res = await fetch(`/api/admin/announcements?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not delete announcement.");
      return;
    }
    toast.success("Announcement deleted.");
    await refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#2457D6]" />
            Publish Announcement
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ann-title">Title</Label>
                <Input
                  id="ann-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekly Mock Test Scheduled"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ann-priority">Priority</Label>
                <select
                  id="ann-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "normal" | "high")}
                  className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                >
                  <option value="normal">Normal</option>
                  <option value="high">Important / High</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-body">Message</Label>
              <Textarea
                id="ann-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the announcement details..."
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-[#101A36]">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Pin to top of Student Dashboard
              </label>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Publish Announcement
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" />}
          title="No announcements published"
          description="Published announcements immediately appear on the Student Dashboard."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {item.pinned ? <Badge variant="navy">Pinned</Badge> : null}
                    {item.priority === "high" ? (
                      <Badge variant="danger">Important</Badge>
                    ) : null}
                  </div>
                  <h3 className="font-semibold text-[#101A36]">{item.title}</h3>
                  <p className="text-sm text-slate-600">{item.body}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => void handleDelete(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

