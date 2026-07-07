import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  DesignHierarchy,
  LayoutDataset,
  TypographyDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface VisualHierarchyRuleConfig {
  version: string;
  minHeadingBodySizeRatio: number;
  minCtaSizeDeltaPx: number;
  groupMinChildCount: number;
  indentTolerancePx: number;
  excludedTypographyRoles: string[];
}

export interface VisualHierarchyRuleInput {
  typography?: TypographyDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;
  colors?: ColorDataset;
  config?: VisualHierarchyRuleConfig;
}

export type VisualHierarchyRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type VisualHierarchyRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type VisualHierarchyRuleResult = VisualHierarchyRuleSuccess | VisualHierarchyRuleFailure;
