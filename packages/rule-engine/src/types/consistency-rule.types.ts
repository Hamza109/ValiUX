import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  LayoutDataset,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface ConsistencyRuleConfig {
  version: string;
  minInstancesForComparison: number;
  typographySizeTolerancePx: number;
  typographyWeightTolerance: number;
  colorHexTolerance: number;
  spacingTolerancePx: number;
  dimensionTolerancePx: number;
  radiusTolerancePx: number;
  variantOverrideTypes: string[];
}

export interface ConsistencyRuleInput {
  variablesComponents?: VariablesComponentsDataset;
  classification?: ComponentClassificationDataset;
  typography?: TypographyDataset;
  colors?: ColorDataset;
  layout?: LayoutDataset;
  config?: ConsistencyRuleConfig;
}

export type ConsistencyRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type ConsistencyRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type ConsistencyRuleResult = ConsistencyRuleSuccess | ConsistencyRuleFailure;

export interface ClassifiedComponentGroup {
  componentType: ClassifiedComponent['componentType'];
  components: ClassifiedComponent[];
}
