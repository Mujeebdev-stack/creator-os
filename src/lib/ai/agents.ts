import { z } from "zod";
import { runTextGateway } from "@/lib/ai/gateway";
import {
  SPECIALIZED_AGENTS,
  extractJsonFromModelText,
  type AgentDefinition,
  type AgentRoleId
} from "@/lib/ai/agent-catalog";
import { sanitizeUntrustedPromptData } from "@/lib/crypto";
import type { ModelSelectionMode } from "@/lib/types";

export { SPECIALIZED_AGENTS, extractJsonFromModelText, type AgentDefinition, type AgentRoleId };

export const AgentHandoffSchema = z.object({
  agent: z.string(),
  summary: z.string(),
  structured_output: z.record(z.unknown()).or(z.array(z.unknown())),
  handoff_notes: z.string().optional(),
  requires_user_approval: z.boolean().default(false)
});

export async function invokeSpecializedAgent(params: {
  agentId: AgentRoleId;
  workspaceId: string;
  userId: string;
  channelId?: string | null;
  objective: string;
  untrustedContext?: string;
  priorHandoff?: unknown;
  selectionMode?: ModelSelectionMode;
  preferredProvider?: string;
  preferredModel?: string;
  confirmedSpend?: boolean;
}) {
  const agent = SPECIALIZED_AGENTS.find((a) => a.id === params.agentId);
  if (!agent) {
    throw new Error(`Unknown agent: ${params.agentId}`);
  }

  const promptParts = [
    `OBJECTIVE:\n${params.objective}`,
    params.priorHandoff
      ? `PRIOR_AGENT_HANDOFF:\n${JSON.stringify(params.priorHandoff).slice(0, 6000)}`
      : "",
    params.untrustedContext
      ? `REFERENCE_CONTEXT:\n${sanitizeUntrustedPromptData(params.untrustedContext, 8000)}`
      : "",
    `Return a JSON object with keys: { "summary": string, "structured_output": object, "handoff_notes": string }.`
  ]
    .filter(Boolean)
    .join("\n\n");

  const gatewayRes = await runTextGateway({
    workspaceId: params.workspaceId,
    userId: params.userId,
    channelId: params.channelId,
    taskType: agent.taskType,
    selectionMode: params.selectionMode,
    preferredProvider: params.preferredProvider,
    preferredModel: params.preferredModel,
    systemPrompt: agent.systemPrompt,
    userPrompt: promptParts,
    confirmedSpend: params.confirmedSpend
  });

  if (!gatewayRes.ok) {
    return {
      ok: false as const,
      agent: agent.id,
      errorCode: gatewayRes.errorCode,
      errorMessage: gatewayRes.errorMessage
    };
  }

  const parsed = extractJsonFromModelText(gatewayRes.text);
  const validated = AgentHandoffSchema.safeParse({
    agent: agent.id,
    summary: typeof parsed.summary === "string" ? parsed.summary : gatewayRes.text.slice(0, 300),
    structured_output:
      typeof parsed.structured_output === "object" && parsed.structured_output !== null
        ? parsed.structured_output
        : parsed,
    handoff_notes: typeof parsed.handoff_notes === "string" ? parsed.handoff_notes : undefined,
    requires_user_approval: agent.requiresApprovalBeforeExternalAction
  });

  return {
    ok: true as const,
    agent: agent.id,
    provider: gatewayRes.provider,
    model: gatewayRes.model,
    fallbackUsed: gatewayRes.fallbackUsed,
    estimatedCostUsd: gatewayRes.estimatedCostUsd,
    result: validated.success
      ? validated.data
      : {
          agent: agent.id,
          summary: gatewayRes.text.slice(0, 300),
          structured_output: parsed,
          requires_user_approval: agent.requiresApprovalBeforeExternalAction
        }
  };
}
