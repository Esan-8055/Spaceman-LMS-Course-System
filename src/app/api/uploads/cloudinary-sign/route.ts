import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/security/rate-limit";

const signRequestSchema = z.object({
  courseId: z.string().trim().max(120).optional().default("general"),
  kind: z.enum(["material", "thumbnail", "question"]).optional().default("material"),
});

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["super_admin", "faculty"]);
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit({
    bucket: "cloudinary_sign",
    identifier: user.uid,
    limit: 60,
    windowSeconds: 300,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not fully configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = signRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload signature parameters." },
        { status: 400 }
      );
    }

    const safeCourseId =
      parsed.data.courseId.replace(/[^a-zA-Z0-9_-]/g, "") || "general";
    const folder = `spaceman-lms/${parsed.data.kind}s/${safeCourseId}`;
    const timestamp = Math.floor(Date.now() / 1000);

    // Cloudinary REST signature: sorted params joined with & + api_secret, SHA-1 hex
    const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    return NextResponse.json({
      cloudName,
      apiKey,
      timestamp,
      folder,
      signature,
    });
  } catch (err) {
    console.error("[api/uploads/cloudinary-sign POST]", err);
    return NextResponse.json(
      { error: "Could not initialize Cloudinary upload signature." },
      { status: 500 }
    );
  }
}

