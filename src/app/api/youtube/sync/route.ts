import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { resolveProviderApiKey } from "@/lib/ai/gateway";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { mutateDb, readDb } from "@/lib/db";

const LookupSchema = z.object({
  action: z.enum(["lookup_public_channel", "sync_analytics"]),
  query: z.string().optional(),
  connectionId: z.string().optional()
});

function extractChannelIdentifier(input: string): { type: "id" | "handle" | "search"; value: string } {
  const trimmed = input.trim();
  const idMatch = trimmed.match(/youtube\.com\/channel\/(UC[\w-]+)/i);
  if (idMatch) return { type: "id", value: idMatch[1] };
  if (/^UC[\w-]{10,}$/.test(trimmed)) return { type: "id", value: trimmed };
  const handleMatch = trimmed.match(/@([\w.-]+)/);
  if (handleMatch) return { type: "handle", value: handleMatch[1] };
  return { type: "search", value: trimmed };
}

export async function POST(req: Request) {
  const access = await requireWorkspaceAccess("editor");
  if (!access.ok) return access.response;

  const body = await req.json();
  const parsed = LookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid YouTube sync request" }, { status: 400 });
  }

  if (parsed.data.action === "lookup_public_channel") {
    const apiKey = await resolveProviderApiKey(access.workspace.id, "youtube_data");
    if (!apiKey) {
      return NextResponse.json(
        {
          ok: false,
          errorCode: "YOUTUBE_API_NOT_CONFIGURED",
          errorMessage:
            "YouTube Data API v3 key is not configured. Add YOUTUBE_API_KEY in AI Studio or .env.local to fetch real public channel & video statistics."
        },
        { status: 422 }
      );
    }

    const q = parsed.data.query || "";
    const parsedId = extractChannelIdentifier(q);
    let channelUrl = "";
    if (parsedId.type === "id") {
      channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
        parsedId.value
      )}&key=${encodeURIComponent(apiKey)}`;
    } else if (parsedId.type === "handle") {
      channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(
        parsedId.value
      )}&key=${encodeURIComponent(apiKey)}`;
    } else {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&maxResults=1&q=${encodeURIComponent(
        parsedId.value
      )}&key=${encodeURIComponent(apiKey)}`;
      const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(15_000) });
      const sJson = await sRes.json();
      const foundId = sJson?.items?.[0]?.id?.channelId;
      if (!foundId) {
        return NextResponse.json({ ok: false, errorMessage: "No public YouTube channel found for query." }, { status: 404 });
      }
      channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
        foundId
      )}&key=${encodeURIComponent(apiKey)}`;
    }

    const chRes = await fetch(channelUrl, { signal: AbortSignal.timeout(15_000) });
    const chJson = await chRes.json();
    const ch = chJson?.items?.[0];
    if (!ch) {
      return NextResponse.json({ ok: false, errorMessage: "Channel metadata unavailable." }, { status: 404 });
    }

    const uploadsPlaylist = ch.contentDetails?.relatedPlaylists?.uploads;
    let recentTitles: string[] = [];
    if (uploadsPlaylist) {
      const plRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=8&playlistId=${encodeURIComponent(
          uploadsPlaylist
        )}&key=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(15_000) }
      );
      const plJson = await plRes.json();
      recentTitles = (plJson?.items || []).map((i: { snippet?: { title?: string } }) => i.snippet?.title || "").filter(Boolean);
    }

    return NextResponse.json({
      ok: true,
      channel: {
        youtube_channel_id: ch.id,
        competitor_name: ch.snippet?.title,
        description: ch.snippet?.description || "",
        public_stats: {
          subscriber_count: ch.statistics?.hiddenSubscriberCount ? null : Number(ch.statistics?.subscriberCount || 0),
          view_count: Number(ch.statistics?.viewCount || 0),
          video_count: Number(ch.statistics?.videoCount || 0),
          recent_titles: recentTitles,
          fetched_via: "YouTube Data API v3"
        }
      }
    });
  }

  // Authorized Analytics Sync
  const db = await readDb();
  const conn = db.youtube_connections.find(
    (c) =>
      c.workspace_id === access.workspace.id &&
      (!parsed.data.connectionId || c.id === parsed.data.connectionId)
  );
  if (!conn || !conn.access_token_encrypted) {
    return NextResponse.json(
      { ok: false, errorMessage: "No connected YouTube OAuth channel found." },
      { status: 404 }
    );
  }

  let accessToken = decryptSecret(conn.access_token_encrypted);
  if (
    conn.token_expires_at &&
    new Date(conn.token_expires_at).getTime() < Date.now() + 60_000 &&
    conn.refresh_token_encrypted &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET
  ) {
    const refreshRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        refresh_token: decryptSecret(conn.refresh_token_encrypted),
        grant_type: "refresh_token"
      })
    });
    const refreshed = await refreshRes.json();
    if (refreshRes.ok && refreshed.access_token) {
      accessToken = refreshed.access_token;
      await mutateDb((state) => {
        const target = state.youtube_connections.find((c) => c.id === conn.id);
        if (target) {
          target.access_token_encrypted = encryptSecret(accessToken);
          target.token_expires_at = new Date(
            Date.now() + Number(refreshed.expires_in || 3600) * 1000
          ).toISOString();
          target.updated_at = new Date().toISOString();
        }
      });
    }
  }

  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10);
  const analyticsUrl = `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${startDate}&endDate=${endDate}&metrics=views,estimatedMinutesWatched,subscribersGained,averageViewDuration&dimensions=day&sort=day`;

  const aRes = await fetch(analyticsUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(20_000)
  });
  const aJson = await aRes.json();
  if (!aRes.ok) {
    return NextResponse.json(
      { ok: false, errorMessage: aJson?.error?.message || "YouTube Analytics API error" },
      { status: 422 }
    );
  }

  const rows = Array.isArray(aJson?.rows) ? aJson.rows : [];
  const snapshots = rows.map((row: [string, number, number, number, number]) => ({
    id: crypto.randomUUID(),
    workspace_id: access.workspace.id,
    channel_id: null,
    snapshot_date: row[0],
    views: Number(row[1] || 0),
    watch_time_hours: Number(((row[2] || 0) / 60).toFixed(2)),
    subscribers_gained: Number(row[3] || 0),
    avg_view_duration_sec: Number(row[4] || 0),
    impressions: 0,
    ctr_pct: null,
    estimated_revenue_usd: null,
    source: "youtube_analytics_api" as const,
    created_at: new Date().toISOString()
  }));

  await mutateDb((state) => {
    state.analytics_snapshots = [
      ...state.analytics_snapshots.filter((s) => s.workspace_id !== access.workspace.id),
      ...snapshots
    ];
  });

  return NextResponse.json({ ok: true, syncedDays: snapshots.length, snapshots });
}
