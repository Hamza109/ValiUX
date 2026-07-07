import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface ContentRuleConfig {
  version: string;
  minLabelLength: number;
  maxHeadingLength: number;
  placeholderPatterns: string[];
  abbreviationAllowlist: string[];
  headingRoles: string[];
}

export interface ContentRuleInput {
  typography?: TypographyDataset;
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;
  layout?: LayoutDataset;
  config?: ContentRuleConfig;
}

export type ContentRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type ContentRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type ContentRuleResult = ContentRuleSuccess | ContentRuleFailure;
