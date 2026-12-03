export interface TextAdapterRequest {
  provider: string;
  model: string;
  apiKey: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

export interface TextAdapterResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AIProviderAdapter {
  slug: string;
  generateText(req: TextAdapterRequest): Promise<TextAdapterResponse>;
  validateKey?(apiKey: string, model: string): Promise<{ ok: boolean; message: string }>;
}
