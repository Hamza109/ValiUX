import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { RuleValidationStage } from '../src/pipeline/stages/rule-validation.stage';
import type { PipelineContext } from '../src/pipeline/pipeline.types';

const fixturesDir = join(__dirname, '..', '..', '..', 'packages', 'rule-engine', 'test', 'fixtures');

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf-8')) as TypographyDataset;
}

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf-8')) as ColorDataset;
}

function loadLayoutFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf-8')) as LayoutDataset;
}

function loadClassificationFixture(name: string): ComponentClassificationDataset {
  return JSON.parse(
    readFileSync(join(fixturesDir, name), 'utf-8'),
  ) as ComponentClassificationDataset;
}

function buildExtraction(
  typography: TypographyDataset,
  colors: ColorDataset,
  layout: LayoutDataset,
): PipelineContext['extraction'] {
  return {
    success: true,
    typography,
    hierarchy: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      nodes: [],
      extractedAt: typography.extractedAt,
    },
    colors,
    layout,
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

describe('RuleValidationStage', () => {
  const stage = new RuleValidationStage();

  it('stores typography findings when extraction contains violations', async () => {
    const typography = loadTypographyFixture('body-too-small.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const ctx: PipelineContext = {
      jobId: 'job-1',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindingCount).toBeGreaterThan(0);
    expect(ctx.ruleFindings?.some((f) => f.category === 'Typography')).toBe(true);
  });

  it('stores color findings when extraction contains color violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('low-contrast-pair.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const ctx: PipelineContext = {
      jobId: 'job-3',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: colors.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Colors')).toBe(true);
  });

  it('stores layout and spacing findings from layout dataset', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('sibling-spacing-mismatch.json');
    const ctx: PipelineContext = {
      jobId: 'job-4',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: layout.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Spacing')).toBe(true);
  });

  it('stores accessibility findings when classification and extraction are present', async () => {
    const typography = loadTypographyFixture('small-body-text.json');
    const colors = loadColorFixture('low-contrast-accessibility.json');
    const layout = loadLayoutFixture('small-touch-target-layout.json');
    const classification = loadClassificationFixture('small-touch-target-classification.json');
    const ctx: PipelineContext = {
      jobId: 'job-5',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: layout.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Accessibility')).toBe(true);
    expect(
      ctx.ruleFindings?.some((f) => f.ruleId === 'accessibility.touch_target.below_minimum'),
    ).toBe(true);
  });

  it('stores form findings when classification contains form violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const classification = JSON.parse(
      readFileSync(join(fixturesDir, 'forms', 'missing-label-classification.json'), 'utf-8'),
    );
    const hierarchy = JSON.parse(
      readFileSync(join(fixturesDir, 'forms', 'missing-label-hierarchy.json'), 'utf-8'),
    );
    const extraction = buildExtraction(typography, colors, layout);
    if (!extraction) {
      throw new Error('Expected extraction fixture');
    }
    extraction.hierarchy = hierarchy;
    const ctx: PipelineContext = {
      jobId: 'job-6',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: hierarchy.rootNodeId,
      extraction,
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Forms')).toBe(true);
    expect(ctx.ruleFindings?.some((f) => f.ruleId === 'forms.label.missing')).toBe(true);
  });

  it('stores button findings when classification and layout contain violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = JSON.parse(
      readFileSync(join(fixturesDir, 'buttons', 'small-button-layout.json'), 'utf-8'),
    ) as LayoutDataset;
    const classification = JSON.parse(
      readFileSync(join(fixturesDir, 'buttons', 'small-button-classification.json'), 'utf-8'),
    );
    const ctx: PipelineContext = {
      jobId: 'job-7',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: layout.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Buttons')).toBe(true);
    expect(ctx.ruleFindings?.some((f) => f.ruleId === 'buttons.size.below_minimum')).toBe(true);
  });

  it('stores navigation findings when classification contains navigation violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const classification = JSON.parse(
      readFileSync(join(fixturesDir, 'navigation', 'tab-nav-classification.json'), 'utf-8'),
    );
    const hierarchy = JSON.parse(
      readFileSync(join(fixturesDir, 'navigation', 'missing-nav-active-state-hierarchy.json'), 'utf-8'),
    );
    const extraction = buildExtraction(typography, colors, layout);
    if (!extraction) {
      throw new Error('Expected extraction fixture');
    }
    extraction.hierarchy = hierarchy;
    const ctx: PipelineContext = {
      jobId: 'job-8',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: hierarchy.rootNodeId,
      extraction,
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Navigation')).toBe(true);
    expect(ctx.ruleFindings?.some((f) => f.ruleId === 'navigation.active_state.missing')).toBe(
      true,
    );
  });

  it('stores visual hierarchy findings when typography contains emphasis violations', async () => {
    const typography = JSON.parse(
      readFileSync(join(fixturesDir, 'visual-hierarchy', 'weak-heading-emphasis-typography.json'), 'utf-8'),
    ) as TypographyDataset;
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const hierarchy = JSON.parse(
      readFileSync(join(fixturesDir, 'visual-hierarchy', 'weak-heading-emphasis-hierarchy.json'), 'utf-8'),
    );
    const extraction = buildExtraction(typography, colors, layout);
    if (!extraction) {
      throw new Error('Expected extraction fixture');
    }
    extraction.hierarchy = hierarchy;
    const ctx: PipelineContext = {
      jobId: 'job-9',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: hierarchy.rootNodeId,
      extraction,
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Visual Hierarchy')).toBe(true);
    expect(
      ctx.ruleFindings?.some((f) => f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak'),
    ).toBe(true);
  });

  it('stores content findings when typography contains clarity violations', async () => {
    const typography = JSON.parse(
      readFileSync(join(fixturesDir, 'content', 'placeholder-lorem-text-typography.json'), 'utf-8'),
    ) as TypographyDataset;
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const ctx: PipelineContext = {
      jobId: 'job-10',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction: buildExtraction(typography, colors, layout),
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Content')).toBe(true);
    expect(
      ctx.ruleFindings?.some((f) => f.ruleId === 'content.clarity.placeholder_like_text'),
    ).toBe(true);
  });

  it('stores consistency findings when variables and classification contain violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const classification = JSON.parse(
      readFileSync(join(fixturesDir, 'consistency', 'token-mismatch-classification.json'), 'utf-8'),
    );
    const extraction = buildExtraction(typography, colors, layout);
    if (!extraction) {
      throw new Error('Expected extraction fixture');
    }
    extraction.variablesComponents = JSON.parse(
      readFileSync(join(fixturesDir, 'consistency', 'token-mismatch-variables.json'), 'utf-8'),
    );
    const ctx: PipelineContext = {
      jobId: 'job-11',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction,
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'Consistency')).toBe(true);
    expect(
      ctx.ruleFindings?.some((f) => f.ruleId === 'consistency.variable.token_mismatch'),
    ).toBe(true);
  });

  it('stores heuristic findings when classification contains UX heuristic violations', async () => {
    const typography = loadTypographyFixture('clean-typography-scale.json');
    const colors = loadColorFixture('empty-colors.json');
    const layout = loadLayoutFixture('empty-layout.json');
    const classification = JSON.parse(
      readFileSync(join(fixturesDir, 'heuristics', 'modal-no-exit-classification.json'), 'utf-8'),
    );
    const extraction = buildExtraction(typography, colors, layout);
    if (!extraction) {
      throw new Error('Expected extraction fixture');
    }
    extraction.hierarchy = JSON.parse(
      readFileSync(join(fixturesDir, 'heuristics', 'modal-no-exit-hierarchy.json'), 'utf-8'),
    );
    const ctx: PipelineContext = {
      jobId: 'job-12',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: typography.rootNodeId,
      extraction,
      classification: { success: true, dataset: classification },
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result).toEqual({ ok: true });
    expect(ctx.ruleFindings?.some((f) => f.category === 'UX Heuristics')).toBe(true);
    expect(
      ctx.ruleFindings?.some((f) => f.ruleId === 'heuristics.user_control.exit_affordance_missing'),
    ).toBe(true);
  });

  it('fails when extraction is missing', async () => {
    const ctx: PipelineContext = {
      jobId: 'job-2',
      userId: 'user-1',
      figmaFileId: 'file-1',
      figmaNodeId: '10:100',
      ruleFindingCount: 0,
      aiFindingCount: 0,
    };

    const result = await stage.execute(ctx);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errorCode).toBe('RULE_VALIDATION_FAILED');
    }
  });
});
