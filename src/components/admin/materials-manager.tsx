"use client";

import { useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type { CourseDTO, UnitDTO } from "@/services/courses";
import type { StudyMaterialDTO } from "@/services/operations";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

interface MaterialsManagerProps {
  courses: CourseDTO[];
  units: UnitDTO[];
  initialMaterials: StudyMaterialDTO[];
}

export function MaterialsManager({
  courses,
  units,
  initialMaterials,
}: MaterialsManagerProps) {
  const [materials, setMaterials] = useState<StudyMaterialDTO[]>(initialMaterials);
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [unitId, setUnitId] = useState("");
  const [topicTag, setTopicTag] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [downloadable, setDownloadable] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const courseUnits = units.filter((u) => u.courseId === courseId);

  async function refresh() {
    const res = await fetch("/api/materials");
    if (res.ok) {
      setMaterials(((await res.json()) as { materials: StudyMaterialDTO[] }).materials);
    }
  }

  async function handleFileUpload(file: File | null) {
    if (!file || !courseId) return;
    if (file.type !== "application/pdf") {
      toast.error("Only PDF files are allowed.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("PDF must be 25 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const signRes = await fetch("/api/uploads/cloudinary-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, kind: "material" }),
      });
      const signData = (await signRes.json()) as {
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        folder?: string;
        signature?: string;
        error?: string;
      };
      if (
        !signRes.ok ||
        !signData.cloudName ||
        !signData.apiKey ||
        !signData.timestamp ||
        !signData.signature ||
        !signData.folder
      ) {
        toast.error(
          signData.error ||
            "Cloudinary upload is not configured yet. Add CLOUDINARY_CLOUD_NAME in .env.local or paste a PDF URL below."
        );
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", signData.apiKey);
      formData.append("timestamp", String(signData.timestamp));
      formData.append("signature", signData.signature);
      formData.append("folder", signData.folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signData.cloudName)}/auto/upload`,
        { method: "POST", body: formData }
      );
      const uploadData = (await uploadRes.json()) as {
        secure_url?: string;
        error?: { message?: string };
      };
      if (!uploadRes.ok || !uploadData.secure_url) {
        toast.error(
          uploadData.error?.message ||
            "Cloudinary upload failed. Ensure PDF delivery is enabled in Cloudinary Security settings."
        );
        return;
      }

      setPdfUrl(uploadData.secure_url);
      setFileSize(file.size);
      if (!title) setTitle(file.name.replace(/\.pdf$/i, ""));
      toast.success("PDF uploaded to Cloudinary!");
    } catch {
      toast.error(
        "Upload failed. Check your Cloudinary configuration or paste a PDF URL below."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfUrl) {
      toast.error("Upload a PDF or provide a valid PDF URL.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          unitId,
          topicTag,
          title,
          description,
          fileUrl: pdfUrl,
          fileSize,
          downloadable,
          isPublished: true,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Could not save study material.");
        return;
      }
      toast.success("Study material published.");
      setTitle("");
      setDescription("");
      setTopicTag("");
      setPdfUrl("");
      setFileSize(0);
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Remove this study material?")) return;
    const res = await fetch(`/api/materials?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not delete material.");
      return;
    }
    toast.success("Material removed.");
    await refresh();
  }

  const unitMap = new Map(units.map((u) => [u.id, `Unit ${String(u.unitNumber).padStart(2, "0")}`]));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-[#2457D6]" />
            Upload Study Material (PDF)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="mat-course">Course</Label>
                <select
                  id="mat-course"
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
                <Label htmlFor="mat-unit">Unit (optional)</Label>
                <select
                  id="mat-unit"
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="clay-select flex h-10 w-full rounded-2xl px-3 text-sm text-[#101A36]"
                >
                  <option value="">General / All Units</option>
                  {courseUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit {String(u.unitNumber).padStart(2, "0")} — {u.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mat-topic">Topic tag (optional)</Label>
                <Input
                  id="mat-topic"
                  value={topicTag}
                  onChange={(e) => setTopicTag(e.target.value)}
                  placeholder="e.g. Molecular Biology"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mat-title">Material title</Label>
                <Input
                  id="mat-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mat-file">Upload PDF to Cloudinary (Free)</Label>
                <label
                  htmlFor="mat-file"
                  className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#2457D6]/40 bg-[#EEF3FF]/40 px-3 text-xs font-medium text-[#2457D6] hover:bg-[#EEF3FF]"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploading ? "Uploading..." : "Choose PDF (max 25 MB)"}
                  <input
                    id="mat-file"
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(e) => void handleFileUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mat-url">PDF URL (auto-filled after upload, or paste URL)</Label>
              <Input
                id="mat-url"
                type="url"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mat-desc">Description</Label>
              <Textarea
                id="mat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of these notes..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-[#101A36]">
                <input
                  type="checkbox"
                  checked={downloadable}
                  onChange={(e) => setDownloadable(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Allow students to download PDF
              </label>
              <Button type="submit" disabled={saving || uploading}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save Study Material
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {materials.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No study materials uploaded yet"
          description="Upload unit-wise and topic-wise PDF notes via Cloudinary or external URLs."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {materials.map((m) => (
            <Card key={m.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5">
                    {m.unitId ? <Badge>{unitMap.get(m.unitId) ?? "Unit"}</Badge> : null}
                    {m.topicTag ? <Badge variant="neutral">{m.topicTag}</Badge> : null}
                  </div>
                  <h3 className="mt-1.5 font-semibold text-[#101A36]">{m.title}</h3>
                  {m.description ? (
                    <p className="mt-0.5 text-xs text-slate-600">{m.description}</p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:bg-red-50"
                  onClick={() => void handleDelete(m.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={m.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </a>
                {m.downloadable ? (
                  <a
                    href={m.fileUrl}
                    download
                    className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

