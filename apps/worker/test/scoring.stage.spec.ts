import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { RuleValidationStage } from '../src/pipeline/stages/rule-validation.stage';
import { ScoringStage } from '../src/pipeline/stages/scoring.stage';
import type { PipelineContext } from '../src/pipeline/pipeline.types';

const fixturesDir = join(__dirname, '..', '..', '..', 'packages', 'rule-engine', 'test', 'fixtures');

describe('ScoringStage', () => {
  const stage = new ScoringStage();

  it('populates scores from rule findings', async () => {
    const typography = JSON.parse(
      readFileSync(join(fixturesDir, 'body-too-small.json'), 'utf-8'),
    ) as TypographyDataset;

    const ctx: PipelineContext = {
      jobId: 'job-score-stage',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction: {
        success: true,
        typography,
        hierarchy: {
          fileId: typography.fileId,
          rootNodeId: typography.rootNodeId,
          nodes: [],
          extractedAt: typography.extractedAt,
        },
        colors: {
          fileId: typography.fileId,
          rootNodeId: typography.rootNodeId,
          hierarchyRootNodeId: typography.hierarchyRootNodeId,
          entries: [],
          contrastPairs: [],
          extractedAt: typography.extractedAt,
        },
        layout: {
          fileId: typography.fileId,
          rootNodeId: typography.rootNodeId,
          hierarchyRootNodeId: typography.hierarchyRootNodeId,
          entries: [],
          extractedAt: typography.extractedAt,
        },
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
      },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const ruleStage = new RuleValidationStage();
    await ruleStage.execute(ctx);

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.scores).toBeDefined();
    expect(ctx.scores?.overall_ux).toBeLessThan(100);
  });
});
