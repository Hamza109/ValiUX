import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface LayoutRuleConfig {
  version: string;
  alignmentTolerancePx: number;
  gridStepPx: number;
  minWhitespaceGapPx: number;
  maxWhitespaceGapPx: number;
}

export interface LayoutRuleInput {
  layout: LayoutDataset;
}

export type LayoutRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type LayoutRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type LayoutRuleResult = LayoutRuleSuccess | LayoutRuleFailure;
