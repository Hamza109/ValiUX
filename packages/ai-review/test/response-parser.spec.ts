import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  deduplicateAgainstRuleFindings,
  parseProviderResponse,
} from '../src/parse/response-parser';
import { AI_REVIEW_DIMENSIONS } from '../src/types/ai-dimension.types';
import type { RuleFinding } from '@ux-validator/rule-engine';

describe('parseProviderResponse', () => {
  it('maps valid provider JSON into AiFinding objects', () => {
    const raw = JSON.stringify({
      findings: [
        {
          dimension: 'visual_hierarchy',
          severity: 'medium',
          title: 'Heading emphasis could be clearer',
          description: 'Primary and secondary headings compete for attention.',
          recommendation: 'Increase contrast between heading levels.',
          reason: 'Similar font sizes reduce scanability.',
          impact: 'Users may miss the primary message.',
          confidence: 'medium',
          nodeId: '950:1100',
        },
      ],
    });

    const findings = parseProviderResponse(raw, 'job-parse-1');

    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      source: 'ai_review',
      category: 'Visual Hierarchy',
      dimension: 'visual_hierarchy',
      severity: 'medium',
      nodeId: '950:1100',
      confidence: 'medium',
    });
  });

  it('rejects malformed provider payloads', () => {
    expect(() => parseProviderResponse('{"items":[]}', 'job-parse-2')).toThrow(
      'Provider response missing findings array',
    );
  });

  it('rejects incomplete findings in strict mode', () => {
    const raw = JSON.stringify({
      findings: [
        {
          dimension: 'visual_hierarchy',
          severity: 'medium',
          title: 'Incomplete',
          description: 'Missing reasoning fields in this provider payload.',
        },
      ],
    });

    const findings = parseProviderResponse(raw, 'job-parse-strict', {
      strictCompleteness: true,
    });

    expect(findings).toHaveLength(0);
  });

  it('parses recorded Gemini fixture with complete fields', () => {
    const raw = readFileSync(
      join(__dirname, 'fixtures', 'gemini-complete-response.json'),
      'utf-8',
    );
    const findings = parseProviderResponse(raw, 'job-gemini', { strictCompleteness: true });

    expect(findings).toHaveLength(1);
    expect(findings[0].recommendation).toBeDefined();
    expect(findings[0].reason).toBeDefined();
    expect(findings[0].impact).toBeDefined();
  });
});

describe('deduplicateAgainstRuleFindings', () => {
  it('removes AI findings that duplicate rule findings without added insight', () => {
    const ruleFindings: RuleFinding[] = [
      {
        id: 'rule-dup',
        source: 'rule_engine',
        category: 'Typography',
        severity: 'medium',
        title: 'Duplicate title',
        description: 'Duplicate description',
        reason: 'Reason',
        recommendation: 'Same recommendation text for duplicate detection.',
        impact: 'Impact',
        ruleId: 'typography.text_size.below_minimum',
        ruleSetVersion: 'typography/v1',
        componentRef: { nodeId: '950:1110' },
      },
    ];

    const aiFindings = parseProviderResponse(
      JSON.stringify({
        findings: AI_REVIEW_DIMENSIONS.map((dimension) => ({
          dimension,
          severity: 'medium',
          title: 'Duplicate title',
          description: 'Duplicate description',
          recommendation: 'Same recommendation text for duplicate detection.',
          reason: 'Reason text long enough for strict completeness validation.',
          impact: 'Impact text describing user consequence for duplicate case.',
          confidence: 'medium',
        })),
      }),
      'job-dedup',
    );

    const deduped = deduplicateAgainstRuleFindings(aiFindings, ruleFindings);
    expect(deduped).toHaveLength(0);
  });
});
