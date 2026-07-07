import { createHash } from 'node:crypto';
import type { FindingSeverity, RuleCategory, RuleFinding } from '../types/rule-finding.types';

export interface CreateFindingParams {
  category: RuleCategory;
  ruleId: string;
  ruleSetVersion: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  nodeId: string;
  name?: string;
}

export interface CreateTypographyFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateColorFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateLayoutFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateSpacingFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateAccessibilityFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateFormFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateButtonFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateNavigationFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateVisualHierarchyFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateContentFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateConsistencyFindingParams extends Omit<CreateFindingParams, 'category'> {}

export interface CreateHeuristicFindingParams extends Omit<CreateFindingParams, 'category'> {}

function buildFindingId(ruleId: string, nodeId: string): string {
  return createHash('sha256').update(`${ruleId}:${nodeId}`).digest('hex').slice(0, 16);
}

function createFinding(params: CreateFindingParams): RuleFinding {
  return {
    id: buildFindingId(params.ruleId, params.nodeId),
    source: 'rule_engine',
    category: params.category,
    severity: params.severity,
    title: params.title,
    description: params.description,
    reason: params.reason,
    recommendation: params.recommendation,
    impact: params.impact,
    ruleId: params.ruleId,
    ruleSetVersion: params.ruleSetVersion,
    componentRef: {
      nodeId: params.nodeId,
      name: params.name,
    },
  };
}

export function createTypographyFinding(params: CreateTypographyFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Typography' });
}

export function createColorFinding(params: CreateColorFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Colors' });
}

export function createLayoutFinding(params: CreateLayoutFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Layout' });
}

export function createSpacingFinding(params: CreateSpacingFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Spacing' });
}

export function createAccessibilityFinding(params: CreateAccessibilityFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Accessibility' });
}

export function createFormFinding(params: CreateFormFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Forms' });
}

export function createButtonFinding(params: CreateButtonFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Buttons' });
}

export function createNavigationFinding(params: CreateNavigationFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Navigation' });
}

export function createVisualHierarchyFinding(
  params: CreateVisualHierarchyFindingParams,
): RuleFinding {
  return createFinding({ ...params, category: 'Visual Hierarchy' });
}

export function createContentFinding(params: CreateContentFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Content' });
}

export function createConsistencyFinding(params: CreateConsistencyFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'Consistency' });
}

export function createHeuristicFinding(params: CreateHeuristicFindingParams): RuleFinding {
  return createFinding({ ...params, category: 'UX Heuristics' });
}
