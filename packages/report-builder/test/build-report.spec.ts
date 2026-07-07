import type { RuleFinding } from '@ux-validator/rule-engine';
import type { AiFinding } from '@ux-validator/ai-review';
import { buildReport, mergeFindings } from '../src/index';

function ruleFinding(): RuleFinding {
  return {
    id: 'rule-1',
    source: 'rule_engine',
    category: 'Typography',
    severity: 'high',
    title: 'Body text too small',
    description: 'Body copy is below minimum readable size for mobile screens.',
    reason: 'Extracted font size is 12px which is below the configured minimum.',
    recommendation: 'Increase body text to at least 14px.',
    impact: 'Users may struggle to read content on smaller devices.',
    ruleId: 'typography.text_size.below_minimum',
    ruleSetVersion: 'typography/v1',
    componentRef: { nodeId: '200:1', name: 'Body' },
  };
}

function aiFinding(): AiFinding {
  return {
    id: 'ai-1',
    source: 'ai_review',
    category: 'Visual Hierarchy',
    severity: 'medium',
    title: 'Competing emphasis elements',
    description: 'Multiple headings compete for attention in the same container.',
    recommendation: 'Reduce the number of emphasized headings in the hero section.',
    reason: 'Typography sample shows three bold headings in one parent frame.',
    impact: 'Users may not identify the primary message quickly.',
    dimension: 'visual_hierarchy',
    nodeId: '200:2',
  };
}

describe('mergeFindings', () => {
  it('normalizes and sorts rule and AI findings', () => {
    const merged = mergeFindings([ruleFinding()], [aiFinding()]);

    expect(merged).toHaveLength(2);
    expect(merged[0].severity).toBe('high');
    expect(merged[0].source).toBe('rule_engine');
    expect(merged[1].source).toBe('ai_review');
    expect(merged[0].affectedComponentRef).toBe('200:1');
  });
});

describe('buildReport', () => {
  it('includes sorted findings and severity summary', () => {
    const findings = mergeFindings([ruleFinding()], [aiFinding()]);
    const scores = {
      overall_ux: 80,
      accessibility: 85,
      visual_design: 75,
      consistency: 90,
      content: 88,
      heuristic: 82,
    };

    const payload = buildReport({
      jobId: 'job-report-1',
      scores,
      classifiedComponentCount: 4,
      findings,
    });

    expect(payload.findings).toHaveLength(2);
    expect(payload.findings[0].severity).toBe('high');
    expect(payload.validationSummary.findingCount).toBe(2);
    expect(payload.improvementAreas.length).toBeGreaterThan(0);
    expect(payload.executiveSummary).toContain('2 prioritized findings');
  });
});
