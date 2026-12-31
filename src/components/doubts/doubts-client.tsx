"use client";

import { useState } from "react";
import { Loader2, MessageSquare, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, UnitDTO } from "@/services/courses";
import type { DoubtMessageDTO, DoubtTicketDTO } from "@/services/operations";
import type { DoubtStatus } from "@/types/lms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";

interface DoubtsClientProps {
  mode: "student" | "staff";
  courses: CourseDTO[];
  units: UnitDTO[];
  initialTickets: DoubtTicketDTO[];
}

function statusVariant(status: DoubtStatus) {
  if (status === "resolved") return "success" as const;
  if (status === "in_progress") return "warning" as const;
  return "default" as const;
}

export function DoubtsClient({
  mode,
  courses,
  units,
  initialTickets,
}: DoubtsClientProps) {
  const [tickets, setTickets] = useState<DoubtTicketDTO[]>(initialTickets);
  const [filter, setFilter] = useState<"all" | DoubtStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialTickets[0]?.id ?? null
  );
  const [messages, setMessages] = useState<DoubtMessageDTO[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [showNew, setShowNew] = useState(false);
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [unitId, setUnitId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const courseUnits = units.filter((u) => u.courseId === courseId);
  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  async function refreshTickets() {
    const res = await fetch("/api/doubts");
    if (res.ok) {
      const data = (await res.json()) as { tickets: DoubtTicketDTO[] };
      setTickets(data.tickets);
    }
  }

  async function openTicket(ticketId: string) {
    setSelectedId(ticketId);
    setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/doubts/${encodeURIComponent(ticketId)}`);
      if (res.ok) {
        const data = (await res.json()) as { messages: DoubtMessageDTO[] };
        setMessages(data.messages);
      }
    } finally {
      setLoadingMsgs(false);
    }
  }

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/doubts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, unitId, subject, description }),
      });
      const data = (await res.json()) as { error?: string; id?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not submit doubt.");
        return;
      }
      toast.success("Doubt submitted to faculty.");
      setSubject("");
      setDescription("");
      setShowNew(false);
      await refreshTickets();
      if (data.id) void openTicket(data.id);
    } finally {
      setSubmitting(false);
    }
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/doubts/${encodeURIComponent(selected.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim() }),
      });
      if (!res.ok) {
        toast.error("Failed to send reply.");
        return;
      }
      setReplyText("");
      await openTicket(selected.id);
      await refreshTickets();
      toast.success("Reply posted.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(ticketId: string, status: DoubtStatus) {
    const res = await fetch(`/api/doubts/${encodeURIComponent(ticketId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("Could not update ticket status.");
      return;
    }
    toast.success(`Status updated to ${status.replace("_", " ")}.`);
    await refreshTickets();
  }

  const filtered =
    filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "open", "in_progress", "resolved"] as const).map((st) => (
            <Button
              key={st}
              type="button"
              size="sm"
              variant={filter === st ? "default" : "outline"}
              onClick={() => setFilter(st)}
            >
              {st === "all"
                ? `All (${tickets.length})`
                : st === "in_progress"
                  ? "In Progress"
                  : st.charAt(0).toUpperCase() + st.slice(1)}
            </Button>
          ))}
        </div>

        {mode === "student" ? (
          <Button type="button" onClick={() => setShowNew((v) => !v)}>
            <Plus className="h-4 w-4" />
            Ask a Doubt
          </Button>
        ) : null}
      </div>

      {mode === "student" && showNew ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Submit a Doubt Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createTicket} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dt-course">Course</Label>
                  <select
                    id="dt-course"
                    value={courseId}
                    onChange={(e) => {
                      setCourseId(e.target.value);
                      setUnitId("");
                    }}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dt-unit">Unit (optional)</Label>
                  <select
                    id="dt-unit"
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                  >
                    <option value="">General</option>
                    {courseUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {String(u.unitNumber).padStart(2, "0")} — {u.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dt-subject">Subject</Label>
                <Input
                  id="dt-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of your doubt"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dt-desc">Describe your doubt</Label>
                <Textarea
                  id="dt-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Include the concept, question reference, or step where you got stuck..."
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Submit Doubt
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNew(false)}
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
          icon={<MessageSquare className="h-6 w-6" />}
          title="No doubt tickets found"
          description={
            mode === "student"
              ? "Click 'Ask a Doubt' to submit a question to your faculty."
              : "Student doubts for your assigned courses will appear here."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((ticket) => (
              <button
                key={ticket.id}
                type="button"
                onClick={() => void openTicket(ticket.id)}
                className={`w-full rounded-3xl border p-4 text-left transition-all ${
                  selectedId === ticket.id
                    ? "border-[#2457D6] bg-[#EEF3FF]/75 shadow-[0_10px_24px_-12px_rgba(36,87,214,0.28),inset_0_2px_1px_rgba(255,255,255,0.9)]"
                    : "clay-card hover:-translate-y-0.5"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={statusVariant(ticket.status)}>
                    {ticket.status.replace("_", " ")}
                  </Badge>
                  <span className="text-[11px] text-slate-500">
                    {ticket.replyCount} replies
                  </span>
                </div>
                <p className="mt-2 font-semibold text-sm text-[#101A36] line-clamp-1">
                  {ticket.subject}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                  {mode === "staff" ? `${ticket.studentName} · ` : ""}
                  {ticket.description}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            {selected ? (
              <Card className="p-5 space-y-4">
                <div className="flex flex-col gap-3 border-b border-[#E3EAF2] pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Badge variant={statusVariant(selected.status)}>
                      {selected.status.replace("_", " ")}
                    </Badge>
                    <h3 className="mt-2 text-lg font-bold text-[#101A36]">
                      {selected.subject}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 whitespace-pre-line">
                      {selected.description}
                    </p>
                  </div>
                  {mode === "staff" ? (
                    <select
                      value={selected.status}
                      onChange={(e) =>
                        void updateStatus(selected.id, e.target.value as DoubtStatus)
                      }
                      className="clay-select h-9 rounded-2xl px-2.5 text-xs font-medium text-[#101A36]"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  ) : null}
                </div>

                <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                  {loadingMsgs ? (
                    <p className="text-xs text-slate-500">Loading thread...</p>
                  ) : messages.length === 0 ? (
                    <p className="text-xs italic text-slate-400">
                      No replies yet. Start the conversation below.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-2xl p-3 text-sm ${
                          m.senderRole === "student"
                            ? "clay-well text-[#101A36]"
                            : "bg-[#EEF3FF] text-[#101A36] shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                          <span>{m.senderName}</span>
                          <span className="uppercase">{m.senderRole.replace("_", " ")}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-line">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendReply} className="flex gap-2 pt-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    required
                  />
                  <Button type="submit" disabled={submitting}>
                    <Send className="h-4 w-4" />
                    Reply
                  </Button>
                </form>
              </Card>
            ) : (
              <Card className="p-8 text-center text-sm text-slate-500">
                Select a ticket on the left to view replies.
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

