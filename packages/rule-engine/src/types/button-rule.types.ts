import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  LayoutDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface ButtonRuleConfig {
  version: string;
  minButtonWidthPx: number;
  minButtonHeightPx: number;
  radiusTolerancePx: number;
  ctaMinContrastRatio: number;
  disabledVariantNames: string[];
  hoverVariantNames: string[];
}

export interface ButtonRuleInput {
  classification?: ComponentClassificationDataset;
  layout?: LayoutDataset;
  colors?: ColorDataset;
  variablesComponents?: VariablesComponentsDataset;
}

export type ButtonRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type ButtonRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type ButtonRuleResult = ButtonRuleSuccess | ButtonRuleFailure;
