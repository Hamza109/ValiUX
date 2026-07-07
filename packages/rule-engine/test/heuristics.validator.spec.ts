import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { loadHeuristicConfig } from '../src/config/load-heuristic-config';
import { runHeuristicRules } from '../src/validators/heuristics/heuristics.validator';
import { evaluateErrorPrevention } from '../src/validators/heuristics/error-prevention.rule';
import { evaluateUserControl } from '../src/validators/heuristics/user-control.rule';
import { evaluateCognitiveLoad } from '../src/validators/heuristics/cognitive-load.rule';
import { evaluateRecognition } from '../src/validators/heuristics/recognition.rule';
import { evaluateSystemStatus } from '../src/validators/heuristics/system-status.rule';
import { evaluateAffordanceConsistency } from '../src/validators/heuristics/affordance-consistency.rule';
import { evaluateAestheticMinimalism } from '../src/validators/heuristics/aesthetic-minimalism.rule';

const heuristicsDir = join(__dirname, 'fixtures', 'heuristics');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(heuristicsDir, name), 'utf-8')) as T;
}

describe('heuristics rule families', () => {
  const config = loadHeuristicConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags destructive actions without warning treatment', () => {
    const findings = evaluateErrorPrevention(
      loadJson('destructive-unmarked-classification.json'),
      loadJson('destructive-unmarked-colors.json'),
      loadJson('destructive-unmarked-typography.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.error_prevention.destructive_unmarked')).toBe(
      true,
    );
    expect(findings.every((f) => f.category === 'UX Heuristics')).toBe(true);
  });

  it('flags destructive flows without cancel path', () => {
    const findings = evaluateErrorPrevention(
      loadJson('destructive-unmarked-classification.json'),
      loadJson('destructive-unmarked-colors.json'),
      loadJson('destructive-unmarked-typography.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.error_prevention.no_cancel_path')).toBe(
      true,
    );
  });

  it('flags modals missing exit affordance', () => {
    const findings = evaluateUserControl(
      loadJson('modal-no-exit-classification.json'),
      undefined,
      loadJson('modal-no-exit-hierarchy.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.user_control.exit_affordance_missing')).toBe(
      true,
    );
  });

  it('flags multiple primary CTAs in one section', () => {
    const findings = evaluateCognitiveLoad(
      loadJson('multiple-primary-ctas-classification.json'),
      loadJson('multiple-primary-ctas-colors.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.cognitive_load.multiple_primary_ctas')).toBe(
      true,
    );
  });

  it('flags icon-only control clusters', () => {
    const findings = evaluateRecognition(
      loadJson('icon-only-cluster-classification.json'),
      loadJson('icon-only-cluster-typography.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.recognition.icon_only_cluster')).toBe(true);
  });

  it('flags empty data containers without empty-state guidance', () => {
    const findings = evaluateSystemStatus(
      loadJson('empty-table-classification.json'),
      undefined,
      loadJson('empty-table-hierarchy.json'),
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.system_status.empty_state_missing')).toBe(
      true,
    );
  });

  it('flags mixed button affordances in the same section', () => {
    const findings = evaluateAffordanceConsistency(
      loadJson('affordance-mismatch-classification.json'),
      loadJson('affordance-mismatch-colors.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.consistency.affordance_mismatch')).toBe(
      true,
    );
    expect(findings.some((f) => f.ruleId.startsWith('consistency.'))).toBe(false);
  });

  it('flags excessive competing emphasis in containers', () => {
    const findings = evaluateAestheticMinimalism(
      loadJson('visual-noise-classification.json'),
      loadJson('visual-noise-typography.json'),
      undefined,
      config,
    );

    expect(findings.some((f) => f.ruleId === 'heuristics.aesthetic.visual_noise')).toBe(true);
  });
});

describe('runHeuristicRules', () => {
  it('returns empty findings when classification is missing', () => {
    expect(runHeuristicRules({})).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'heuristics/v1',
    });
  });

  it('aggregates heuristic violations across rule families', () => {
    const modalResult = runHeuristicRules({
      classification: loadJson('modal-no-exit-classification.json'),
      hierarchy: loadJson('empty-table-hierarchy.json'),
    });
    const cognitiveResult = runHeuristicRules({
      classification: loadJson('multiple-primary-ctas-classification.json'),
      colors: loadJson('multiple-primary-ctas-colors.json'),
      typography: loadJson('multiple-primary-ctas-typography.json'),
    });

    expect(
      modalResult.success &&
        modalResult.findings.some(
          (f) => f.ruleId === 'heuristics.user_control.exit_affordance_missing',
        ),
    ).toBe(true);
    expect(
      cognitiveResult.success &&
        cognitiveResult.findings.some(
          (f) => f.ruleId === 'heuristics.cognitive_load.multiple_primary_ctas',
        ),
    ).toBe(true);
  });
});
