import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyPassword } from "@/lib/crypto";
import { logAuditEvent, readDb } from "@/lib/db";
import { checkRateLimit, setSessionCookies } from "@/lib/auth/session";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`login:${ip}`, 25, 60_000)) {
    return NextResponse.json({ error: "Too many login attempts. Please try again shortly." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email and password required" }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = await readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email && !u.deleted_at);
    if (!user || !user.password_hash || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const membership = db.workspace_members.find((m) => m.user_id === user.id);
    const workspaceId = user.default_workspace_id || membership?.workspace_id;

    await setSessionCookies(user, workspaceId);
    await logAuditEvent({
      workspaceId: workspaceId ?? null,
      actorUserId: user.id,
      action: "user.logged_in",
      resourceType: "user",
      resourceId: user.id
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        email_verified: user.email_verified,
        is_super_admin: user.is_super_admin
      }
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
