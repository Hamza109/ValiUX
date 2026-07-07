import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  DesignHierarchy,
  LayoutDataset,
  TypographyDataset,
} from '@ux-validator/design-extractor';
import type { RuleFinding } from './rule-finding.types';

export interface HeuristicRuleConfig {
  version: string;
  destructiveLabelPatterns: string[];
  warningColorRoles: string[];
  maxPrimaryCtasPerSection: number;
  minIconOnlyClusterSize: number;
  maxEmphasisElementsPerContainer: number;
  emptyStatePatterns: string[];
  cancelLabelPatterns: string[];
}

export interface HeuristicRuleInput {
  classification?: ComponentClassificationDataset;
  typography?: TypographyDataset;
  colors?: ColorDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  config?: HeuristicRuleConfig;
}

export type HeuristicRuleSuccess = {
  success: true;
  findings: RuleFinding[];
  ruleSetVersion: string;
};

export type HeuristicRuleFailure = {
  success: false;
  errorCode: string;
  errorMessage: string;
};

export type HeuristicRuleResult = HeuristicRuleSuccess | HeuristicRuleFailure;

export interface SectionGroup {
  parentNodeId: string;
  parentName: string;
  components: ClassifiedComponent[];
}
