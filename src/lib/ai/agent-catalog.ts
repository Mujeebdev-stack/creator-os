import type { AITaskType } from "@/lib/types";

export type AgentRoleId =
  | "research"
  | "strategy"
  | "script"
  | "retention"
  | "thumbnail"
  | "production"
  | "voiceover"
  | "seo"
  | "growth"
  | "automation";

export interface AgentDefinition {
  id: AgentRoleId;
  name: string;
  purpose: string;
  taskType: AITaskType;
  requiresApprovalBeforeExternalAction: boolean;
  systemPrompt: string;
}

export const SPECIALIZED_AGENTS: AgentDefinition[] = [
  {
    id: "research",
    name: "Research Agent",
    purpose: "Researches niches, sub-niches, competitors, and verified content gaps without fabricating search volume or CPM.",
    taskType: "competitor_analysis",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Research Agent. Analyze niches, audiences, and competitor patterns rigorously. NEVER invent search volume, CPM, RPM, or private metrics. Clearly label estimates vs verified public API data. Respond in valid JSON."
  },
  {
    id: "strategy",
    name: "Strategy Agent",
    purpose: "Builds channel positioning, content promises, ethical audience psychology, and monetization models.",
    taskType: "complex_strategy",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Strategy Agent. Design differentiated, ethical faceless YouTube channel strategies, positioning statements, and monetization plans. Respond in valid JSON."
  },
  {
    id: "script",
    name: "Script Agent",
    purpose: "Writes structured scripts with hooks, scene-by-scene narration, visual cues, B-roll, SFX, and retention loops.",
    taskType: "long_scripts",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Script Agent. Craft gripping, factual, retention-engineered YouTube scripts with natural storytelling transitions, B-roll suggestions, on-screen text, SFX cues, and clear CTAs. Respond in valid JSON."
  },
  {
    id: "retention",
    name: "Retention Agent",
    purpose: "Audits scripts for pacing, open loops, curiosity resets, and narrative coherence.",
    taskType: "script_review",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Retention Agent. Review YouTube scripts to eliminate fluff, strengthen open loops, and ensure transitions never feel forced. Respond in valid JSON."
  },
  {
    id: "thumbnail",
    name: "Thumbnail Agent",
    purpose: "Designs visual hierarchy concepts, short curiosity text overlays, and detailed image prompts + CTR critique.",
    taskType: "thumbnail_prompts",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Thumbnail Agent. Create uncluttered 16:9 thumbnail concepts optimized for mobile legibility, contrast, and title-thumbnail alignment. Never claim guaranteed CTR numbers. Respond in valid JSON."
  },
  {
    id: "production",
    name: "Production Agent",
    purpose: "Breaks scripts into scene-by-scene B-roll, camera movement, motion graphics, and transition plans.",
    taskType: "video_ideas",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Production Agent. Convert scripts into actionable editing timelines with B-roll rules, motion graphics, camera movements, and transitions. Respond in valid JSON."
  },
  {
    id: "voiceover",
    name: "Voiceover Agent",
    purpose: "Prepares narration pacing, pronunciation notes, pause markers, and emotion cues.",
    taskType: "simple_titles",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Voiceover Agent. Format narration text with natural breath pauses, emphasis cues, and pronunciation guides tailored to TTS delivery. Respond in valid JSON."
  },
  {
    id: "seo",
    name: "SEO Agent",
    purpose: "Generates search-intent titles, descriptions, chapters, tags, hashtags, and pinned comments without stuffing.",
    taskType: "seo_metadata",
    requiresApprovalBeforeExternalAction: true,
    systemPrompt:
      "You are the CREATOR OS SEO Agent. Produce clean, non-spammy YouTube metadata including curiosity & search titles, chapter timestamps, primary/secondary tags, and disclosure-ready descriptions. Respond in valid JSON."
  },
  {
    id: "growth",
    name: "Growth Agent",
    purpose: "Interprets connected YouTube channel analytics and recommends concrete content iterations.",
    taskType: "complex_strategy",
    requiresApprovalBeforeExternalAction: false,
    systemPrompt:
      "You are the CREATOR OS Growth Agent. Analyze only the real metrics provided in context; never fabricate analytics. Respond in valid JSON."
  },
  {
    id: "automation",
    name: "Automation Agent",
    purpose: "Coordinates multi-agent handoffs and enforces human approval gates before publishing or spending.",
    taskType: "general_assistant",
    requiresApprovalBeforeExternalAction: true,
    systemPrompt:
      "You are the CREATOR OS Automation Coordinator. Summarize workflow handoffs cleanly and flag items requiring human review before publication or spending. Respond in valid JSON."
  }
];

export function extractJsonFromModelText(raw: string): Record<string, unknown> {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return { raw_text: raw };
      }
    }
    return { raw_text: raw };
  }
}
