import crypto from "crypto";
import { NextResponse } from "next/server";
import { encryptSecret } from "@/lib/crypto";
import { logAuditEvent, mutateDb } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const stateRaw = searchParams.get("state");
  const errorParam = searchParams.get("error");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (errorParam || !code || !stateRaw) {
    return NextResponse.redirect(
      `${appUrl}/growth?yt_error=${encodeURIComponent(errorParam || "Missing authorization code")}`
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/growth?yt_error=oauth_not_configured`);
  }

  try {
    const state = JSON.parse(Buffer.from(stateRaw, "base64url").toString("utf8")) as {
      workspaceId: string;
      userId: string;
    };

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/youtube/callback`,
        grant_type: "authorization_code"
      })
    });
    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) {
      throw new Error(tokens.error_description || "Token exchange failed");
    }

    const chRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
      { headers: { Authorization: `Bearer ${tokens.access_token}` } }
    );
    const chJson = await chRes.json();
    const items = Array.isArray(chJson?.items) ? chJson.items : [];
    const now = new Date().toISOString();

    await mutateDb((db) => {
      for (const item of items) {
        const ytId = String(item.id);
        const existing = db.youtube_connections.find(
          (c) => c.workspace_id === state.workspaceId && c.youtube_channel_id === ytId
        );
        const expiresAt = tokens.expires_in
          ? new Date(Date.now() + Number(tokens.expires_in) * 1000).toISOString()
          : null;
        if (existing) {
          existing.channel_title = item.snippet?.title || existing.channel_title;
          existing.thumbnail_url = item.snippet?.thumbnails?.default?.url || null;
          existing.access_token_encrypted = encryptSecret(tokens.access_token);
          if (tokens.refresh_token) {
            existing.refresh_token_encrypted = encryptSecret(tokens.refresh_token);
          }
          existing.token_expires_at = expiresAt;
          existing.updated_at = now;
        } else {
          db.youtube_connections.push({
            id: crypto.randomUUID(),
            workspace_id: state.workspaceId,
            youtube_channel_id: ytId,
            channel_title: item.snippet?.title || "YouTube Channel",
            thumbnail_url: item.snippet?.thumbnails?.default?.url || null,
            scopes: String(tokens.scope || "").split(" ").filter(Boolean),
            access_token_encrypted: encryptSecret(tokens.access_token),
            refresh_token_encrypted: tokens.refresh_token ? encryptSecret(tokens.refresh_token) : null,
            token_expires_at: expiresAt,
            connected_by: state.userId,
            created_at: now,
            updated_at: now
          });
        }
      }
    });

    await logAuditEvent({
      workspaceId: state.workspaceId,
      actorUserId: state.userId,
      action: "youtube.oauth_connected",
      resourceType: "youtube_connection",
      metadata: { channelCount: items.length }
    });

    return NextResponse.redirect(`${appUrl}/growth?yt_connected=1`);
  } catch (err) {
    return NextResponse.redirect(
      `${appUrl}/growth?yt_error=${encodeURIComponent(
        err instanceof Error ? err.message : "OAuth callback failed"
      )}`
    );
  }
}
