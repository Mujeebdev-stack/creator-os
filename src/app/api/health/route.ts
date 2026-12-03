import { NextResponse } from "next/server";
import { isSupabaseConfigured, readDb } from "@/lib/db";

export async function GET() {
  const supabaseReady = isSupabaseConfigured();
  const db = await readDb();
  return NextResponse.json({
    ok: true,
    app: "CREATOR OS",
    storageMode: supabaseReady ? "supabase_postgres" : "local_persistent_db",
    supabaseConfigured: supabaseReady,
    youtubeOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    plansCount: db.subscription_plans.length,
    timestamp: new Date().toISOString()
  });
}
