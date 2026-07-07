import type { ColorDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface ColorRuleConfig {
  version: string;
  wcagAaNormalTextRatio: number;
  wcagAaLargeTextRatio: number;
  primaryPalette: string[];
  secondaryPalette: string[];
  consistencyHexTolerance: number;
  maxPrimaryUsagePercent: number;
  minPrimaryUsagePercent: number;
}

export interface ColorRuleInput {
  colors: ColorDataset;
}

export type ColorRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type ColorRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type ColorRuleResult = ColorRuleSuccess | ColorRuleFailure;
