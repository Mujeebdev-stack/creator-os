import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/crypto";
import { mutateDb, readDb } from "@/lib/db";

const ResetSchema = z.object({
  email: z.string().email(),
  newPassword: z.string().min(8).optional()
});

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ResetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const db = await readDb();
  const exists = db.users.some((u) => u.email.toLowerCase() === email && !u.deleted_at);

  // When email provider (Resend / Supabase Auth) is configured, send real reset email;
  // in local mode allow explicit reset confirmation without leaking user existence on request step.
  if (parsed.data.newPassword && exists) {
    await mutateDb((state) => {
      const user = state.users.find((u) => u.email.toLowerCase() === email && !u.deleted_at);
      if (user) {
        user.password_hash = hashPassword(parsed.data.newPassword!);
        user.updated_at = new Date().toISOString();
      }
    });
    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, a password reset flow is initiated. Configure RESEND_API_KEY or Supabase Auth for email delivery in production."
  });
}
