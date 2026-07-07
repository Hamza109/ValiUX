import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  DesignHierarchy,
  LayoutDataset,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface RuleValidationInput {
  jobId: string;
  typography?: TypographyDataset;
  colors?: ColorDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;
  variablesComponents?: VariablesComponentsDataset;
  classifiedComponentCount?: number;
}

export type RuleValidationSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion?: string;
};

export type RuleValidationFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type RuleValidationResult = RuleValidationSuccess | RuleValidationFailure;

export type RuleValidationError = RuleValidationFailure;
