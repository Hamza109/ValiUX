import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export type InferredRole = 'heading' | 'body' | 'caption' | 'label';

export interface TypographyRuleConfig {
  version: string;
  minimumBodyFontSizePx: number;
  minimumCaptionFontSizePx: number;
  minimumLineHeightRatio: number;
  maxFontFamiliesPerRoleGroup: number;
  hierarchyMinSizeSteps: number;
  displayFontFamilies: string[];
}

export interface TypographyRuleInput {
  typography: TypographyDataset;
  hierarchy?: DesignHierarchy;
}

export type TypographyRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type TypographyRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type TypographyRuleResult = TypographyRuleSuccess | TypographyRuleFailure;
