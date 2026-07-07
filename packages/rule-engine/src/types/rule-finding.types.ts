export type RuleCategory =
  | 'Typography'
  | 'Colors'
  | 'Layout'
  | 'Spacing'
  | 'Accessibility'
  | 'Forms'
  | 'Buttons'
  | 'Navigation'
  | 'Visual Hierarchy'
  | 'Content'
  | 'Consistency'
  | 'UX Heuristics';

export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface ComponentRef {
  nodeId: string;
  name?: string;
}

export interface RuleFinding {
  id: string;
  source: 'rule_engine';
  category: RuleCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  ruleId: string;
  ruleSetVersion: string;
  componentRef: ComponentRef;
}
