import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getNavbarSummary } from "@/services/navbar";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const summary = await getNavbarSummary(user);
    return NextResponse.json(summary, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/navbar-summary GET]", error);
    return NextResponse.json(
      { error: "Unable to load workspace summary." },
      { status: 500 }
    );
  }
}

