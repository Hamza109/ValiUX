import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding } from '@ux-validator/rule-engine';
import { ReportGenerationStage } from '../src/pipeline/stages/report-generation.stage';
import type { PipelineContext } from '../src/pipeline/pipeline.types';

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

describe('ReportGenerationStage', () => {
  const reportPersister = {
    createFromPayload: jest.fn().mockResolvedValue({ id: 'report-1' }),
  };

  const stage = new ReportGenerationStage(reportPersister);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('persists sorted findings with scores', async () => {
    const ctx: PipelineContext = {
      jobId: 'job-report-stage',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: '10:100',
      ruleFindings: [ruleFinding()],
      ruleFindingCount: 1,
      aiFindings: [aiFinding()],
      aiFindingCount: 1,
      scores: {
        overall_ux: 80,
        accessibility: 85,
        visual_design: 75,
        consistency: 90,
        content: 88,
        heuristic: 82,
      },
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.reportId).toBe('report-1');
    expect(reportPersister.createFromPayload).toHaveBeenCalledTimes(1);

    const payload = reportPersister.createFromPayload.mock.calls[0][2];
    expect(payload.findings).toHaveLength(2);
    expect(payload.findings[0].severity).toBe('high');
    expect(payload.findings[0].source).toBe('rule_engine');
    expect(payload.findings[1].source).toBe('ai_review');
    expect(payload.scores.overall_ux).toBe(80);
  });

  it('fails when scores are missing', async () => {
    const ctx: PipelineContext = {
      jobId: 'job-report-stage-2',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: '10:100',
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({
      ok: false,
      errorCode: 'REPORT_GENERATION_FAILED',
      errorMessage: 'Scores are missing before report generation.',
    });
    expect(reportPersister.createFromPayload).not.toHaveBeenCalled();
  });
});
