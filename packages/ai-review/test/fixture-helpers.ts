import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { AiReviewExtraction } from '../src/types/ai-review-input.types';

const fixturesDir = join(__dirname, 'fixtures');

function loadTypography(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(fixturesDir, name), 'utf-8')) as TypographyDataset;
}

export function buildExtractionFromTypography(typography: TypographyDataset): AiReviewExtraction {
  return {
    success: true,
    typography,
    hierarchy: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      nodes: [
        {
          id: typography.rootNodeId,
          name: 'Screen',
          type: 'FRAME',
          parentId: null,
          childIds: [],
          depth: 0,
        },
      ],
      extractedAt: typography.extractedAt,
    },
    colors: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      entries: [],
      contrastPairs: [],
      extractedAt: typography.extractedAt,
    },
    layout: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      entries: [],
      extractedAt: typography.extractedAt,
    },
    media: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      entries: [],
      extractedAt: typography.extractedAt,
    },
    variablesComponents: {
      fileId: typography.fileId,
      rootNodeId: typography.rootNodeId,
      hierarchyRootNodeId: typography.hierarchyRootNodeId,
      bindings: [],
      instances: [],
      definitions: [],
      extractedAt: typography.extractedAt,
    },
  };
}

export function loadRichExtraction(): AiReviewExtraction {
  return buildExtractionFromTypography(loadTypography('rich-typography.json'));
}

export function loadSparseExtraction(): AiReviewExtraction {
  return buildExtractionFromTypography(loadTypography('sparse-typography.json'));
}
