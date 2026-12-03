import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireWorkspaceAccess } from "@/lib/auth/session";
import { AI_PROVIDER_CATALOG, getProviderDefinition } from "@/lib/ai/catalog";
import { fetchProviderLiveModels, testProviderConnection } from "@/lib/ai/gateway";
import { encryptSecret, maskSecretHint } from "@/lib/crypto";
import { logAuditEvent, mutateDb, readDb } from "@/lib/db";

const SaveProviderSchema = z.object({
  provider_slug: z.string().min(1),
  enabled: z.boolean().optional(),
  default_model: z.string().optional(),
  priority_order: z.number().int().min(1).max(999).optional(),
  api_key: z.string().optional()
});

const TestProviderSchema = z.object({
  action: z.literal("test"),
  provider_slug: z.string().min(1)
});

export async function GET() {
  const access = await requireWorkspaceAccess("viewer");
  if (!access.ok) return access.response;

  const db = await readDb();
  const wsConfigs = db.ai_providers.filter((p) => p.workspace_id === access.workspace.id);
  const wsSecrets = db.ai_provider_secrets.filter((s) => s.workspace_id === access.workspace.id);
  const wsLogs = db.ai_usage_logs.filter((l) => l.workspace_id === access.workspace.id);

  const providers = AI_PROVIDER_CATALOG.map((def) => {
    const cfg = wsConfigs.find((c) => c.provider_slug === def.slug);
    const sec = wsSecrets.find((s) => s.provider_slug === def.slug);
    const hasEnvKey = Boolean(process.env[def.envVarName]);
    const logs = wsLogs.filter((l) => l.provider_slug === def.slug);
    const errorCount = logs.filter((l) => l.status === "error").length;
    const totalSpend = logs.reduce((sum, l) => sum + (l.actual_cost_usd ?? l.estimated_cost_usd), 0);

    return {
      slug: def.slug,
      name: def.name,
      category: def.category,
      description: def.description,
      docsUrl: def.docsUrl,
      envVarName: def.envVarName,
      models: def.models,
      enabled: cfg ? cfg.enabled : hasEnvKey,
      default_model: cfg?.default_model || def.defaultModel,
      priority_order: cfg?.priority_order ?? 100,
      has_workspace_key: Boolean(sec),
      has_env_key: hasEnvKey,
      key_hint: sec?.key_hint || (hasEnvKey ? "Server ENV configured" : ""),
      last_test_status: cfg?.last_test_status ?? "untested",
      last_test_at: cfg?.last_test_at ?? null,
      last_error: cfg?.last_error ?? null,
      request_count: logs.length,
      error_count: errorCount,
      total_spend_usd: Number(totalSpend.toFixed(6))
    };
  });

  return NextResponse.json({ providers });
}

export async function POST(req: Request) {
  const body = await req.json();

  if (body?.action === "fetch_models") {
    const access = await requireWorkspaceAccess("editor");
    if (!access.ok) return access.response;
    const parsed = TestProviderSchema.safeParse({
      action: "test",
      provider_slug: body?.provider_slug
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid model sync request" }, { status: 400 });
    }
    const result = await fetchProviderLiveModels(access.workspace.id, parsed.data.provider_slug);
    return NextResponse.json(result, { status: result.ok ? 200 : 422 });
  }

  if (body?.action === "test") {
    const access = await requireWorkspaceAccess("editor");
    if (!access.ok) return access.response;
    const parsed = TestProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid test request" }, { status: 400 });
    }
    const result = await testProviderConnection(access.workspace.id, parsed.data.provider_slug);
    await mutateDb((db) => {
      const now = new Date().toISOString();
      const existing = db.ai_providers.find(
        (p) =>
          p.workspace_id === access.workspace.id &&
          p.provider_slug === parsed.data.provider_slug
      );
      const def = getProviderDefinition(parsed.data.provider_slug);
      if (existing) {
        existing.last_test_status = result.ok ? "ok" : "error";
        existing.last_test_at = now;
        existing.last_error = result.ok ? null : result.message;
        existing.updated_at = now;
      } else if (def) {
        db.ai_providers.push({
          id: crypto.randomUUID(),
          workspace_id: access.workspace.id,
          provider_slug: def.slug,
          category: def.category,
          enabled: result.ok,
          default_model: def.defaultModel,
          priority_order: 100,
          last_test_status: result.ok ? "ok" : "error",
          last_test_at: now,
          last_error: result.ok ? null : result.message,
          created_at: now,
          updated_at: now
        });
      }
    });
    return NextResponse.json(result);
  }

  const access = await requireWorkspaceAccess("admin");
  if (!access.ok) return access.response;

  const parsed = SaveProviderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid provider settings" }, { status: 400 });
  }

  const def = getProviderDefinition(parsed.data.provider_slug);
  if (!def) {
    return NextResponse.json({ error: "Unknown AI provider" }, { status: 404 });
  }

  const now = new Date().toISOString();
  await mutateDb((db) => {
    const existing = db.ai_providers.find(
      (p) => p.workspace_id === access.workspace.id && p.provider_slug === def.slug
    );
    if (existing) {
      if (parsed.data.enabled !== undefined) existing.enabled = parsed.data.enabled;
      if (parsed.data.default_model) existing.default_model = parsed.data.default_model;
      if (parsed.data.priority_order !== undefined) existing.priority_order = parsed.data.priority_order;
      existing.updated_at = now;
    } else {
      db.ai_providers.push({
        id: crypto.randomUUID(),
        workspace_id: access.workspace.id,
        provider_slug: def.slug,
        category: def.category,
        enabled: parsed.data.enabled ?? Boolean(parsed.data.api_key),
        default_model: parsed.data.default_model || def.defaultModel,
        priority_order: parsed.data.priority_order ?? 100,
        last_test_status: "untested",
        last_test_at: null,
        last_error: null,
        created_at: now,
        updated_at: now
      });
    }

    if (parsed.data.api_key && parsed.data.api_key.trim().length > 0) {
      const cleanKey = parsed.data.api_key.trim();
      const encrypted = encryptSecret(cleanKey);
      const hint = maskSecretHint(cleanKey);
      const existingCred = db.encrypted_credentials.find(
        (s) => s.workspace_id === access.workspace.id && s.provider_slug === def.slug
      );
      if (existingCred) {
        existingCred.encrypted_api_key = encrypted;
        existingCred.key_hint = hint;
        existingCred.validation_status = "untested";
        existingCred.updated_by = access.ctx.user.id;
        existingCred.updated_at = now;
      } else {
        db.encrypted_credentials.push({
          id: crypto.randomUUID(),
          workspace_id: access.workspace.id,
          provider_slug: def.slug,
          encrypted_api_key: encrypted,
          key_hint: hint,
          validation_status: "untested",
          last_validated_at: null,
          updated_by: access.ctx.user.id,
          created_at: now,
          updated_at: now
        });
      }
      const existingSecret = db.ai_provider_secrets.find(
        (s) => s.workspace_id === access.workspace.id && s.provider_slug === def.slug
      );
      if (existingSecret) {
        existingSecret.encrypted_api_key = encrypted;
        existingSecret.key_hint = hint;
        existingSecret.updated_by = access.ctx.user.id;
        existingSecret.updated_at = now;
      } else {
        db.ai_provider_secrets.push({
          id: crypto.randomUUID(),
          workspace_id: access.workspace.id,
          provider_slug: def.slug,
          encrypted_api_key: encrypted,
          key_hint: hint,
          updated_by: access.ctx.user.id,
          created_at: now,
          updated_at: now
        });
      }
    }
  });

  await logAuditEvent({
    workspaceId: access.workspace.id,
    actorUserId: access.ctx.user.id,
    action: "ai_provider.updated",
    resourceType: "ai_provider",
    resourceId: def.slug,
    metadata: { enabled: parsed.data.enabled, keyUpdated: Boolean(parsed.data.api_key) }
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const access = await requireWorkspaceAccess("admin");
  if (!access.ok) return access.response;

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("provider_slug");
  if (!slug) {
    return NextResponse.json({ error: "provider_slug required" }, { status: 400 });
  }

  await mutateDb((db) => {
    db.encrypted_credentials = db.encrypted_credentials.filter(
      (s) => !(s.workspace_id === access.workspace.id && s.provider_slug === slug)
    );
    db.ai_provider_secrets = db.ai_provider_secrets.filter(
      (s) => !(s.workspace_id === access.workspace.id && s.provider_slug === slug)
    );
    const cfg = db.ai_providers.find(
      (p) => p.workspace_id === access.workspace.id && p.provider_slug === slug
    );
    if (cfg) {
      cfg.enabled = false;
      cfg.updated_at = new Date().toISOString();
    }
  });

  return NextResponse.json({ ok: true });
}
