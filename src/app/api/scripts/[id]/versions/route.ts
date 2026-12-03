import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { insertRecord, readDb } from "@/lib/db";

const VersionSchema = z.object({
  title: z.string().min(1),
  content_md: z.string(),
  change_summary: z.string().optional()
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const { id } = await params;
  const db = await readDb();
  const versions = db.script_versions
    .filter((v) => v.workspace_id === access.workspace.id && v.script_id === id)
    .sort((a, b) => b.version_number - a.version_number);

  return NextResponse.json({ versions });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  const { id } = await params;
  const body = await req.json();
  const parsed = VersionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid version payload" }, { status: 400 });
  }

  const db = await readDb();
  const existing = db.script_versions.filter(
    (v) => v.workspace_id === access.workspace.id && v.script_id === id
  );
  const nextNumber = existing.reduce((max, v) => Math.max(max, v.version_number), 0) + 1;

  const record = await insertRecord("script_versions", {
    id: crypto.randomUUID(),
    workspace_id: access.workspace.id,
    script_id: id,
    version_number: nextNumber,
    title: parsed.data.title,
    content_md: parsed.data.content_md,
    change_summary: parsed.data.change_summary || `Snapshot v${nextNumber}`,
    created_by: access.ctx.user.id,
    created_at: new Date().toISOString()
  });

  return NextResponse.json({ ok: true, version: record });
}
