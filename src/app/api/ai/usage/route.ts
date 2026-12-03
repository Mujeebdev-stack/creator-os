import { NextResponse } from "next/server";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { readDb } from "@/lib/db";

export async function GET() {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const db = await readDb();
  const logs = db.ai_usage_logs.filter((l) => l.workspace_id === access.workspace.id);
  const credits = db.usage_credits.find((c) => c.workspace_id === access.workspace.id);

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const monthPrefix = new Date().toISOString().slice(0, 7);

  const dailySpend = logs
    .filter((l) => l.created_at.startsWith(todayPrefix))
    .reduce((acc, l) => acc + (l.actual_cost_usd ?? l.estimated_cost_usd), 0);

  const monthlySpend = logs
    .filter((l) => l.created_at.startsWith(monthPrefix))
    .reduce((acc, l) => acc + (l.actual_cost_usd ?? l.estimated_cost_usd), 0);

  const byProviderMap = new Map<
    string,
    { provider: string; requests: number; errors: number; tokens: number; costUsd: number }
  >();

  for (const log of logs) {
    const existing = byProviderMap.get(log.provider_slug) ?? {
      provider: log.provider_slug,
      requests: 0,
      errors: 0,
      tokens: 0,
      costUsd: 0
    };
    existing.requests += 1;
    if (log.status === "error") existing.errors += 1;
    existing.tokens += log.input_tokens + log.output_tokens;
    existing.costUsd += log.actual_cost_usd ?? log.estimated_cost_usd;
    byProviderMap.set(log.provider_slug, existing);
  }

  return NextResponse.json({
    credits: credits || { total_credits: 25000, used_credits: 0 },
    monthlyLimitUsd: access.workspace.monthly_spend_limit_usd,
    spendingProtectionEnabled: access.workspace.spending_protection_enabled,
    dailySpendUsd: Number(dailySpend.toFixed(6)),
    monthlySpendUsd: Number(monthlySpend.toFixed(6)),
    byProvider: Array.from(byProviderMap.values()),
    recentLogs: logs.slice(0, 50)
  });
}
