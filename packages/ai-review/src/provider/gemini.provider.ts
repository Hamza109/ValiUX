import { AI_REVIEW_PROVIDER_UNAVAILABLE, AI_REVIEW_TIMEOUT } from '../types/ai-error.codes';
import type { AiProviderAdapter, AiProviderRequest, AiProviderResponse } from './ai-provider.adapter';

export interface GeminiProviderOptions {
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

export function createGeminiProvider(options: GeminiProviderOptions): AiProviderAdapter {
  const baseUrl = options.baseUrl ?? 'https://generativelanguage.googleapis.com/v1beta';

  return {
    name: 'gemini',
    async complete(
      request: AiProviderRequest,
      providerOptions: { timeoutMs: number },
    ): Promise<AiProviderResponse> {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), providerOptions.timeoutMs);

      try {
        const url = `${baseUrl}/models/${encodeURIComponent(options.model)}:generateContent?key=${encodeURIComponent(options.apiKey)}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: request.systemPrompt }],
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: request.userPrompt }],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Gemini provider returned HTTP ${response.status}`);
        }

        const payload = (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!content) {
          throw new Error('Gemini provider returned empty content');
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

export function createGeminiProviderFromApiKey(
  apiKey: string,
  model: string,
  baseUrl?: string,
): AiProviderAdapter {
  if (!apiKey) {
    throw new Error(AI_REVIEW_PROVIDER_UNAVAILABLE);
  }

  return createGeminiProvider({ apiKey, model, baseUrl });
}
