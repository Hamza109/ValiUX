export interface AiProviderRequest {
  systemPrompt: string;
  userPrompt: string;
  responseFormat: 'json';
}

export interface AiProviderResponse {
  rawText: string;
}

export interface AiProviderAdapter {
  readonly name: string;
  complete(request: AiProviderRequest, options: { timeoutMs: number }): Promise<AiProviderResponse>;
}
