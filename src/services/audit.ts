import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { UserRole } from "@/types/lms";

interface AuditEntryInput {
  actorUid: string;
  actorRole: UserRole | "system";
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}

/**
 * Appends an immutable audit trail entry for administrative & privileged mutations.
 */
export async function writeAuditLog(input: AuditEntryInput): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;

  try {
    await getAdminDb().collection("auditLogs").add({
      actorUid: input.actorUid,
      actorRole: input.actorRole,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      summary: input.summary,
      metadata: input.metadata ?? {},
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error("[writeAuditLog]", err);
  }
}

