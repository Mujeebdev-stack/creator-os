import { NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { readDb } from "@/lib/db";

export async function GET(req: Request) {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  if (!q) return NextResponse.json({ results: [] });

  const db = await readDb();
  const wsId = access.workspace.id;

  const results: Array<{ id: string; title: string; type: string; href: string }> = [];

  for (const ch of db.channels.filter((c) => c.workspace_id === wsId && !c.deleted_at)) {
    if (ch.name.toLowerCase().includes(q) || ch.niche.toLowerCase().includes(q)) {
      results.push({ id: ch.id, title: ch.name, type: "Channel", href: "/strategy" });
    }
  }
  for (const idea of db.video_ideas.filter((v) => v.workspace_id === wsId && !v.deleted_at)) {
    if (idea.title.toLowerCase().includes(q)) {
      results.push({ id: idea.id, title: idea.title, type: "Video Idea", href: "/automation" });
    }
  }
  for (const script of db.scripts.filter((s) => s.workspace_id === wsId && !s.deleted_at)) {
    if (script.title.toLowerCase().includes(q) || script.topic.toLowerCase().includes(q)) {
      results.push({ id: script.id, title: script.title, type: "Script", href: "/scripts" });
    }
  }
  for (const prompt of db.prompts.filter((p) => p.workspace_id === wsId && !p.deleted_at)) {
    if (prompt.title.toLowerCase().includes(q)) {
      results.push({ id: prompt.id, title: prompt.title, type: "Prompt", href: "/automation" });
    }
  }
  for (const asset of db.assets.filter((a) => a.workspace_id === wsId && !a.deleted_at)) {
    if (asset.name.toLowerCase().includes(q)) {
      results.push({ id: asset.id, title: asset.name, type: "Asset", href: "/assets" });
    }
  }

  return NextResponse.json({ results: results.slice(0, 15) });
}
