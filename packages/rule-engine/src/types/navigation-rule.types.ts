import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  DesignHierarchy,
  LayoutDataset,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface NavigationRuleConfig {
  version: string;
  minTouchTargetPx: number;
  maxMenuDepth: number;
  spacingTolerancePx: number;
  styleTolerancePx: number;
  activeStateVariantNames: string[];
}

export interface NavigationRuleInput {
  classification?: ComponentClassificationDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  typography?: TypographyDataset;
  variablesComponents?: VariablesComponentsDataset;
}

export type NavigationRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type NavigationRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type NavigationRuleResult = NavigationRuleSuccess | NavigationRuleFailure;
