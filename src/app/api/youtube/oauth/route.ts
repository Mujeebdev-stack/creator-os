import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { readDb } from "@/lib/db";

export async function GET(req: Request) {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const configured = Boolean(clientId && clientSecret);

  const db = await readDb();
  const connections = db.youtube_connections
    .filter((c) => c.workspace_id === access.workspace.id)
    .map((c) => ({
      id: c.id,
      youtube_channel_id: c.youtube_channel_id,
      channel_title: c.channel_title,
      thumbnail_url: c.thumbnail_url,
      scopes: c.scopes,
      updated_at: c.updated_at
    }));

  const snapshots = db.analytics_snapshots.filter(
    (s) => s.workspace_id === access.workspace.id
  );

  const { searchParams } = new URL(req.url);
  const includeUploadScope = searchParams.get("upload") === "1";

  let authUrl: string | null = null;
  if (configured && clientId) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const redirectUri = `${appUrl}/api/youtube/callback`;
    const scopes = [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/yt-analytics.readonly"
    ];
    if (includeUploadScope) {
      scopes.push("https://www.googleapis.com/auth/youtube.upload");
    }
    const statePayload = Buffer.from(
      JSON.stringify({
        workspaceId: access.workspace.id,
        userId: access.ctx.user.id,
        nonce: crypto.randomBytes(8).toString("hex")
      })
    ).toString("base64url");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      scope: scopes.join(" "),
      state: statePayload
    });
    authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  return NextResponse.json({
    configured,
    authUrl,
    connections,
    snapshots,
    requiredEnvVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"]
  });
}
