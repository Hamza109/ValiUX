import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { AiReviewStage } from '../src/pipeline/stages/ai-review.stage';
import type { PipelineContext } from '../src/pipeline/pipeline.types';

const fixturesDir = join(__dirname, '..', '..', '..', 'packages', 'ai-review', 'test', 'fixtures');

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf-8')) as TypographyDataset;
}

function loadColorFixture(): ColorDataset {
  return {
    fileId: 'file-ai-review',
    rootNodeId: '950:1000',
    hierarchyRootNodeId: '950:1000',
    entries: [],
    contrastPairs: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  };
}

function loadLayoutFixture(): LayoutDataset {
  return {
    fileId: 'file-ai-review',
    rootNodeId: '950:1000',
    hierarchyRootNodeId: '950:1000',
    entries: [],
    extractedAt: '2026-07-06T00:00:00.000Z',
  };
}

function buildExtraction(typography: TypographyDataset): PipelineContext['extraction'] {
  return {
    success: true,
    typography,
    hierarchy: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      nodes: [],
      extractedAt: typography.extractedAt,
    },
    colors: loadColorFixture(),
    layout: loadLayoutFixture(),
    media: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      entries: [],
      extractedAt: typography.extractedAt,
    },
    variablesComponents: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      bindings: [],
      instances: [],
      definitions: [],
      extractedAt: typography.extractedAt,
    },
  };
}

describe('AiReviewStage', () => {
  const stage = new AiReviewStage();

  beforeEach(() => {
    process.env.AI_REVIEW_PROVIDER = 'mock';
  });

  afterEach(() => {
    delete process.env.AI_REVIEW_PROVIDER;
  });

  it('stores AI findings when extraction is present', async () => {
    const typography = loadTypographyFixture('rich-typography.json');
    const ctx: PipelineContext = {
      jobId: 'job-ai-stage-1',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction: buildExtraction(typography),
      ruleFindings: [],
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.aiFindingCount).toBe(10);
    expect(ctx.aiFindings?.every((finding) => finding.source === 'ai_review')).toBe(true);
    expect(
      ctx.aiFindings?.every(
        (finding) => finding.recommendation && finding.reason && finding.impact,
      ),
    ).toBe(true);
    expect(ctx.aiFindings?.some((finding) => finding.dimension === 'overall_usability')).toBe(true);
  });

  it('skips AI review when extraction is missing', async () => {
    const ctx: PipelineContext = {
      jobId: 'job-ai-stage-2',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: '10:100',
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.aiFindingCount).toBe(0);
    expect(ctx.aiFindings).toBeUndefined();
  });
});
