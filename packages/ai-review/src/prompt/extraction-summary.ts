import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { AiReviewExtraction } from '../types/ai-review-input.types';

export interface ExtractionSummary {
  text: string;
  sparse: boolean;
}

function countClassification(dataset?: ComponentClassificationDataset): number {
  if (!dataset) {
    return 0;
  }

  return (
    dataset.interactive.classifiedComponents.length +
    dataset.navigation.classifiedComponents.length +
    dataset.content.classifiedComponents.length
  );
}

export function summarizeExtraction(
  extraction: AiReviewExtraction,
  classification?: ComponentClassificationDataset,
): ExtractionSummary {
  const typographyCount = extraction.typography.entries.length;
  const colorCount = extraction.colors.entries.length;
  const layoutCount = extraction.layout.entries.length;
  const hierarchyCount = extraction.hierarchy.nodes.length;
  const variableBindings = extraction.variablesComponents.bindings.length;
  const componentInstances = extraction.variablesComponents.instances.length;
  const classifiedCount = countClassification(classification);

  const sparse =
    typographyCount < 3 &&
    hierarchyCount < 5 &&
    classifiedCount < 2 &&
    layoutCount < 2;

  const lines = [
    `fileId: ${extraction.typography.fileId}`,
    `rootNodeId: ${extraction.typography.rootNodeId}`,
    `typographyEntries: ${typographyCount}`,
    `colorEntries: ${colorCount}`,
    `layoutEntries: ${layoutCount}`,
    `hierarchyNodes: ${hierarchyCount}`,
    `variableBindings: ${variableBindings}`,
    `componentInstances: ${componentInstances}`,
    `classifiedComponents: ${classifiedCount}`,
    `SPARSE_DATA: ${sparse}`,
  ];

  if (typographyCount > 0) {
    const sample = extraction.typography.entries
      .slice(0, 5)
      .map((entry) => `- ${entry.nodeId} "${entry.name}" (${entry.fontSize ?? 'n/a'}px)`)
      .join('\n');
    lines.push('typographySample:', sample);
  }

  if (hierarchyCount > 0) {
    const sample = extraction.hierarchy.nodes
      .slice(0, 8)
      .map((node) => `- ${node.id} ${node.type} "${node.name}" depth=${node.depth}`)
      .join('\n');
    lines.push('hierarchySample:', sample);
  }

  return {
    sparse,
    text: lines.join('\n'),
  };
}
