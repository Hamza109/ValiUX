import type { RuleFinding } from '@ux-validator/rule-engine';
import {
  AI_REVIEW_DIMENSION_LABELS,
  isAiReviewDimension,
  type AiReviewDimension,
} from '../types/ai-dimension.types';
import type { AiFinding, AiFindingConfidence, AiFindingSeverity } from '../types/ai-finding.types';
import { validateAiFindingCompleteness } from './finding-completeness';

const SEVERITIES: AiFindingSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];
const CONFIDENCE_LEVELS: AiFindingConfidence[] = ['high', 'medium', 'low'];
const MIN_TEXT_LENGTH = 10;

interface RawAiFinding {
  dimension?: string;
  severity?: string;
  title?: string;
  description?: string;
  recommendation?: string;
  reason?: string;
  impact?: string;
  confidence?: string;
  nodeId?: string;
}

export interface ParseProviderOptions {
  strictCompleteness?: boolean;
}

function isSeverity(value: string): value is AiFindingSeverity {
  return (SEVERITIES as readonly string[]).includes(value);
}

function isConfidence(value: string): value is AiFindingConfidence {
  return (CONFIDENCE_LEVELS as readonly string[]).includes(value);
}

function hasMinLength(value: string | undefined): boolean {
  return Boolean(value && value.trim().length >= MIN_TEXT_LENGTH);
}

function buildAiFindingId(jobId: string, dimension: AiReviewDimension, index: number): string {
  return `ai-${dimension}-${jobId}-${index}`;
}

export function parseProviderResponse(
  rawText: string,
  jobId: string,
  options: ParseProviderOptions = {},
): AiFinding[] {
  const payload = JSON.parse(rawText) as { findings?: RawAiFinding[] };
  if (!Array.isArray(payload.findings)) {
    throw new Error('Provider response missing findings array');
  }

  const strictCompleteness = options.strictCompleteness ?? true;
  const findings: AiFinding[] = [];

  payload.findings.forEach((raw, index) => {
    if (!raw.dimension || !isAiReviewDimension(raw.dimension)) {
      return;
    }

    if (!raw.title || !raw.description || !raw.severity || !isSeverity(raw.severity)) {
      return;
    }

    if (
      strictCompleteness &&
      (!hasMinLength(raw.recommendation) ||
        !hasMinLength(raw.reason) ||
        !hasMinLength(raw.impact) ||
        raw.description.trim().length < MIN_TEXT_LENGTH)
    ) {
      return;
    }

    const dimension = raw.dimension;
    const finding: AiFinding = {
      id: buildAiFindingId(jobId, dimension, index),
      source: 'ai_review',
      category: AI_REVIEW_DIMENSION_LABELS[dimension],
      severity: raw.severity,
      title: raw.title,
      description: raw.description,
      dimension,
    };

    if (raw.recommendation) {
      finding.recommendation = raw.recommendation;
    }
    if (raw.reason) {
      finding.reason = raw.reason;
    }
    if (raw.impact) {
      finding.impact = raw.impact;
    }
    if (raw.nodeId) {
      finding.nodeId = raw.nodeId;
    }
    if (raw.confidence && isConfidence(raw.confidence)) {
      finding.confidence = raw.confidence;
    }

    if (strictCompleteness && !validateAiFindingCompleteness(finding).valid) {
      return;
    }

    findings.push(finding);
  });

  return findings;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function deduplicateAgainstRuleFindings(
  aiFindings: AiFinding[],
  ruleFindings: RuleFinding[],
): AiFinding[] {
  if (ruleFindings.length === 0) {
    return aiFindings;
  }

  return aiFindings.filter((aiFinding) => {
    const aiTitle = normalizeText(aiFinding.title);
    const aiDescription = normalizeText(aiFinding.description);

    return !ruleFindings.some((ruleFinding) => {
      const ruleTitle = normalizeText(ruleFinding.title);
      const ruleDescription = normalizeText(ruleFinding.description);
      const duplicateTitle = aiTitle === ruleTitle;
      const duplicateDescription = aiDescription === ruleDescription;
      const lacksAddedInsight =
        !aiFinding.recommendation ||
        normalizeText(aiFinding.recommendation) === normalizeText(ruleFinding.recommendation);

      return duplicateTitle && duplicateDescription && lacksAddedInsight;
    });
  });
}
