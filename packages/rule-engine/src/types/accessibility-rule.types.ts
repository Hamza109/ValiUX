import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  DesignHierarchy,
  LayoutDataset,
  TypographyDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface AccessibilityRuleConfig {
  version: string;
  wcagAaNormalTextRatio: number;
  minTouchTargetPx: number;
  minBodyTextSizePx: number;
  excludedTypographyRoles: string[];
}

export interface AccessibilityRuleInput {
  colors?: ColorDataset;
  typography?: TypographyDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;
}

export type AccessibilityRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type AccessibilityRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type AccessibilityRuleResult = AccessibilityRuleSuccess | AccessibilityRuleFailure;
