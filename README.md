# Spaceman Academy — Online Learning Management System (LMS)

Production-ready LMS built for **CSIR-NET Life Sciences** and competitive exam preparation using **Next.js 16 (App Router, Turbopack)**, **TypeScript**, **Tailwind CSS 4**, **Firebase (Auth, Firestore, Storage, Admin SDK)**, **Recharts**, and **Razorpay-ready billing**.

## Core Features

- **Role-Based Portals:** Super Admin Console (16 modules), Course-Scoped Faculty Portal, and Student Portal.
- **Security Architecture:**
  - HTTP-only `__session` cookies verified via Firebase Admin SDK (revocation-checked).
  - Server-enforced RBAC via Firebase Auth custom claims (`super_admin`, `faculty`, `student`).
  - **AES-256-GCM encrypted opaque route tokens** (`ROUTE_ENCRYPTION_KEY`) hiding raw Firestore IDs on dynamic URLs (`/courses/[token]`, `/exams/[token]`, `/exams/attempt/[attemptToken]`, `/results/[resultToken]`, `/r/[token]`).
  - Strict CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and Firestore-backed rate limiting.
  - Answer keys isolated exclusively in server-only `questionKeys/{questionId}` (never sent to client browsers before submission).
- **Courses & Video Learning:** Dynamic course/unit/lesson management, one-click **CSIR-NET Life Sciences** 14 blank editable unit initializer, privacy-enhanced `youtube-nocookie.com` embeds, PDF notes, resume tracking, and completion percentages.
- **Online CBT Examination Engine:** 6 exam types, single & multiple-correct MCQs, optional CSIR-NET Part A/B/C caps, server countdown timer, auto-submit, 5-state NTA-style question palette, transactional idempotent scoring, Recharts analytics, weak-topic detection, and post-exam remediation links to lessons.
- **Study Materials, Announcements & Doubts:** Free Cloudinary PDF uploads (25 MB limit), pinned announcements, and threaded Doubt Support (`open` → `in_progress` → `resolved`).
- **Gamification & Subscriptions:** Idempotent server-side XP ledger (`xpLedger`), daily streaks, achievement badges, weekly/monthly leaderboards, dynamic admin-configured plans (no hardcoded prices), manual cohort grants, and HMAC-verified Razorpay checkout + idempotent webhooks.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase Web App config, server-only `FIREBASE_ADMIN_*` credentials, and a 64-character hex `ROUTE_ENCRYPTION_KEY`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Never commit `.env.local` or any `*-firebase-adminsdk-*.json` file.
4. Create your first Super Admin account:
   ```bash
   node scripts/seed-super-admin.mjs admin@example.com "Admin Name" "StrongPassword123"
   ```
5. Run locally:
   ```bash
   npm run dev
   ```

## Firebase Console & Rules Deployment

1. Enable **Authentication → Email/Password** and add your local + Vercel domains under **Authorized Domains**.
2. Create **Cloud Firestore** (`asia-south1` recommended) on the free Spark plan.
3. Log in and deploy Firestore rules and composite indexes:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,firestore:indexes --project spacemanlibrary
   ```

## Enabling Razorpay Later

1. Set these environment variables locally and in Vercel:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET` (server-only)
   - `RAZORPAY_WEBHOOK_SECRET` (server-only)
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - `NEXT_PUBLIC_RAZORPAY_ENABLED=true`
2. Configure Razorpay webhook URL: `https://<your-domain>/api/payments/webhook` for events `payment.captured` and `order.paid`.

## Vercel Deployment Checklist

- Add all variables from `.env.example` (never upload service account JSON files).
- Ensure `ROUTE_ENCRYPTION_KEY` is persistent across deployments so encrypted links remain valid.
- Verify `npm run build` passes cleanly before promoting to production.
- Consider enabling **Firebase App Check** (reCAPTCHA v3 / Enterprise) before public launch.
