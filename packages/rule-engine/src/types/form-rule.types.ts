import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  DesignHierarchy,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface FormRuleConfig {
  version: string;
  labelSiblingSearchDepth: number;
  placeholderAsLabelForbidden: boolean;
  labelNamePatterns: string[];
  placeholderNamePatterns: string[];
  requiredNamePatterns: string[];
  requiredIndicatorPatterns: string[];
  errorVariantNames: string[];
  validationMessagePatterns: string[];
}

export interface FormRuleInput {
  classification?: ComponentClassificationDataset;
  hierarchy?: DesignHierarchy;
  typography?: TypographyDataset;
  variablesComponents?: VariablesComponentsDataset;
}

export type FormRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type FormRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type FormRuleResult = FormRuleSuccess | FormRuleFailure;
