import { AI_REVIEW_PROVIDER_ERROR, AI_REVIEW_TIMEOUT } from '../types/ai-error.codes';
import type { AiProviderAdapter, AiProviderRequest, AiProviderResponse } from './ai-provider.adapter';

interface OpenAiCompatibleOptions {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

function extractJsonContent(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('{')) {
    return trimmed;
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  return fenced?.[1]?.trim() ?? trimmed;
}

export function createOpenAiCompatibleProvider(
  options: OpenAiCompatibleOptions,
): AiProviderAdapter {
  const baseUrl = options.baseUrl ?? 'https://api.openai.com/v1';

  return {
    name: 'openai',
    async complete(
      request: AiProviderRequest,
      providerOptions: { timeoutMs: number },
    ): Promise<AiProviderResponse> {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), providerOptions.timeoutMs);

      try {
        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${options.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: options.model,
            temperature: 0.2,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: request.systemPrompt },
              { role: 'user', content: request.userPrompt },
            ],
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`OpenAI-compatible provider returned HTTP ${response.status}`);
        }

        const payload = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = payload.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('OpenAI-compatible provider returned empty content');
        }

        return { rawText: extractJsonContent(content) };
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error(AI_REVIEW_TIMEOUT);
        }

        throw error;
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
