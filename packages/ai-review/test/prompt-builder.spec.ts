import { ANTI_HALLUCINATION_INSTRUCTIONS } from '../src/prompt/anti-hallucination';
import { buildAiReviewPrompt } from '../src/prompt/prompt-builder';
import type { RuleFinding } from '@ux-validator/rule-engine';
import { loadRichExtraction, loadSparseExtraction } from './fixture-helpers';

describe('buildAiReviewPrompt', () => {
  it('includes extraction summary and rule findings in the user prompt', () => {
    const ruleFindings: RuleFinding[] = [
      {
        id: 'rule-1',
        source: 'rule_engine',
        category: 'Typography',
        severity: 'medium',
        title: 'Body text too small',
        description: 'Body copy is below minimum readable size.',
        reason: 'Small text reduces readability.',
        recommendation: 'Increase body text to at least 14px.',
        impact: 'Users may struggle to read content.',
        ruleId: 'typography.text_size.below_minimum',
        ruleSetVersion: 'typography/v1',
        componentRef: { nodeId: '950:1110', name: 'Body Copy' },
      },
    ];

    const prompt = buildAiReviewPrompt({
      jobId: 'job-prompt-1',
      extraction: loadRichExtraction(),
      ruleFindings,
    });

    expect(prompt.systemPrompt).toContain(ANTI_HALLUCINATION_INSTRUCTIONS);
    expect(prompt.userPrompt).toContain('jobId: job-prompt-1');
    expect(prompt.userPrompt).toContain('typographyEntries:');
    expect(prompt.userPrompt).toContain('ruleFindings:');
    expect(prompt.userPrompt).toContain('typography.text_size.below_minimum');
    expect(prompt.userPrompt).toContain('visual_hierarchy');
    expect(prompt.userPrompt).toContain('overall_usability');
    expect(prompt.sparse).toBe(false);
  });

  it('marks sparse extraction and includes uncertainty context', () => {
    const prompt = buildAiReviewPrompt({
      jobId: 'job-prompt-sparse',
      extraction: loadSparseExtraction(),
      ruleFindings: [],
    });

    expect(prompt.sparse).toBe(true);
    expect(prompt.userPrompt).toContain('SPARSE_DATA: true');
    expect(prompt.userPrompt).toContain('ruleFindings: none');
    expect(prompt.systemPrompt).toContain('Do not invent screens');
  });
});
