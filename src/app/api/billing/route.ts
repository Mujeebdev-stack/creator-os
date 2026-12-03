import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { logAuditEvent, mutateDb, readDb } from "@/lib/db";

const ChangePlanSchema = z.object({
  plan_code: z.string().min(1),
  billing_provider: z.enum(["none", "stripe", "manual_pk", "payfast", "lemonsqueezy"]).default("none")
});

export async function GET() {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const db = await readDb();
  const plans = db.subscription_plans.filter((p) => p.is_active);
  const subscription = db.subscriptions.find((s) => s.workspace_id === access.workspace.id);
  const credits = db.usage_credits.find((c) => c.workspace_id === access.workspace.id);

  return NextResponse.json({
    plans,
    subscription,
    credits,
    gateways: {
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      pakistanBillingEnabled:
        db.feature_flags.find((f) => f.key === "pakistan_billing_adapter")?.enabled ?? true
    }
  });
}

export async function POST(req: Request) {
  const access = await requireWorkspaceAccess("owner");
  if (!access.ok) return access.response;

  const body = await req.json();
  const parsed = ChangePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription change" }, { status: 400 });
  }

  const db = await readDb();
  const targetPlan = db.subscription_plans.find((p) => p.plan_code === parsed.data.plan_code);
  if (!targetPlan) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  if (parsed.data.billing_provider === "stripe" && !process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      {
        error: "Stripe is not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in your environment.",
        setupRequired: true
      },
      { status: 422 }
    );
  }

  await mutateDb((state) => {
    const sub = state.subscriptions.find((s) => s.workspace_id === access.workspace.id);
    if (sub) {
      sub.plan_code = targetPlan.plan_code;
      sub.billing_provider = parsed.data.billing_provider;
      sub.status = parsed.data.billing_provider === "manual_pk" && targetPlan.monthly_price_usd > 0 ? "trialing" : "active";
      sub.updated_at = new Date().toISOString();
    }
    const cred = state.usage_credits.find((c) => c.workspace_id === access.workspace.id);
    if (cred) {
      cred.total_credits = targetPlan.monthly_ai_credits;
      cred.updated_at = new Date().toISOString();
    }
  });

  await logAuditEvent({
    workspaceId: access.workspace.id,
    actorUserId: access.ctx.user.id,
    action: "subscription.updated",
    resourceType: "subscription",
    metadata: { plan_code: targetPlan.plan_code, billing_provider: parsed.data.billing_provider }
  });

  return NextResponse.json({ ok: true, plan: targetPlan });
}
