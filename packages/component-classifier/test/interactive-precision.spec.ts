import * as fs from 'fs';
import * as path from 'path';

import { classifyInteractiveComponents } from '../src/interactive.classifier';
import { loadClassificationFixture } from './helpers/load-fixture';

interface ManifestEntry {
  file: string;
  buttons: string[];
  inputFields: string[];
  formGroupings: string[];
}

interface Manifest {
  fixtures: ManifestEntry[];
}

function recall(expected: string[], actual: string[]): number {
  if (expected.length === 0) {
    return 1;
  }
  const actualSet = new Set(actual);
  const hits = expected.filter((nodeId) => actualSet.has(nodeId)).length;
  return hits / expected.length;
}

describe('interactive precision gate', () => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, 'fixtures', 'labeled', 'interactive-precision.manifest.json'),
      'utf-8',
    ),
  ) as Manifest;

  const recalls = {
    button: [] as number[],
    input_field: [] as number[],
    form_grouping: [] as number[],
  };

  for (const entry of manifest.fixtures) {
    it(`meets recall targets for ${entry.file}`, () => {
      const input = loadClassificationFixture(entry.file);
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const actualButtons = result.dataset.classifiedComponents
        .filter((component) => component.componentType === 'button')
        .map((component) => component.nodeId);
      const actualInputs = result.dataset.classifiedComponents
        .filter((component) => component.componentType === 'input_field')
        .map((component) => component.nodeId);
      const actualFormContainers = result.dataset.formGroupings.map(
        (grouping) => grouping.containerNodeId,
      );

      const buttonRecall = recall(entry.buttons, actualButtons);
      const inputRecall = recall(entry.inputFields, actualInputs);
      const formRecall = recall(entry.formGroupings, actualFormContainers);

      if (entry.buttons.length > 0) {
        recalls.button.push(buttonRecall);
      }
      if (entry.inputFields.length > 0) {
        recalls.input_field.push(inputRecall);
      }
      if (entry.formGroupings.length > 0) {
        recalls.form_grouping.push(formRecall);
      }

      expect(buttonRecall).toBeGreaterThanOrEqual(0.8);
      expect(inputRecall).toBeGreaterThanOrEqual(0.8);
      expect(formRecall).toBeGreaterThanOrEqual(0.8);
    });
  }

  it('meets macro-averaged per-category recall ≥ 80%', () => {
    const average = (values: number[]) =>
      values.length === 0 ? 1 : values.reduce((sum, value) => sum + value, 0) / values.length;

    const macroRecall =
      (average(recalls.button) +
        average(recalls.input_field) +
        average(recalls.form_grouping)) /
      3;

    expect(macroRecall).toBeGreaterThanOrEqual(0.8);
  });
});
