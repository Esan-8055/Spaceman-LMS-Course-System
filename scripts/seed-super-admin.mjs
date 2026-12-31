#!/usr/bin/env node
/**
 * Safe one-time CLI script to promote or create the initial Super Admin account.
 * Usage:
 *   node scripts/seed-super-admin.mjs admin@spacemanacademy.in "Full Name" "StrongPass123"
 *
 * Reads Firebase Admin credentials strictly from .env.local (never hardcoded).
 */
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvLocal();

  const [, , emailArg, nameArg, passwordArg] = process.argv;
  if (!emailArg) {
    console.error(
      'Usage: node scripts/seed-super-admin.mjs <email> [displayName] [passwordIfNew]'
    );
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const displayName = (nameArg || "Super Admin").trim();
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing FIREBASE_ADMIN_* credentials in .env.local.");
  }

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });

  const auth = getAuth(app);
  const db = getFirestore(app);

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`Found existing user: ${userRecord.uid}`);
  } catch {
    if (!passwordArg || passwordArg.length < 8) {
      throw new Error(
        "User does not exist yet. Pass a password (min 8 chars) as the 3rd argument."
      );
    }
    userRecord = await auth.createUser({
      email,
      password: passwordArg,
      displayName,
      emailVerified: true,
    });
    console.log(`Created new Super Admin user: ${userRecord.uid}`);
  }

  await auth.setCustomUserClaims(userRecord.uid, { role: "super_admin" });

  await db
    .collection("users")
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        displayName,
        email,
        role: "super_admin",
        status: "active",
        assignedCourseIds: [],
        assignedUnitIds: [],
        dailyGoalMinutes: 60,
        streakCount: 0,
        longestStreak: 0,
        totalXp: 0,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  await db.collection("auditLogs").add({
    actorUid: "cli-bootstrap",
    actorRole: "system",
    action: "BOOTSTRAP_SUPER_ADMIN",
    resourceType: "user",
    resourceId: userRecord.uid,
    summary: `Assigned super_admin role to ${email}`,
    createdAt: FieldValue.serverTimestamp(),
  });

  console.log(`Success: ${email} is now a super_admin (UID: ${userRecord.uid}).`);
}

main().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});

