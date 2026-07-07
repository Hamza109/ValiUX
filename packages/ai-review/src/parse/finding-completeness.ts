import type { AiFinding } from '../types/ai-finding.types';

const REQUIRED_TEXT_FIELDS = ['description', 'recommendation', 'reason', 'impact'] as const;
const MIN_FIELD_LENGTH = 10;

export interface AiFindingCompletenessResult {
  valid: boolean;
  missingFields: string[];
}

export function validateAiFindingCompleteness(finding: AiFinding): AiFindingCompletenessResult {
  const missingFields: string[] = [];

  for (const field of REQUIRED_TEXT_FIELDS) {
    const value = finding[field];
    if (!value || value.trim().length < MIN_FIELD_LENGTH) {
      missingFields.push(field);
    }
  }

  return {
    valid: missingFields.length === 0,
    missingFields,
  };
}

export function filterCompleteFindings(findings: AiFinding[]): AiFinding[] {
  return findings.filter((finding) => validateAiFindingCompleteness(finding).valid);
}
