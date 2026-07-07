import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface SpacingRuleConfig {
  version: string;
  allowedSpacingScale: number[];
  maxSpacingDeltaPx: number;
  requireSymmetricPadding: boolean;
}

export interface SpacingRuleInput {
  layout: LayoutDataset;
}

export type SpacingRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type SpacingRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type SpacingRuleResult = SpacingRuleSuccess | SpacingRuleFailure;
