import * as fs from 'fs';
import * as path from 'path';

import { extractDesign } from '@ux-validator/design-extractor';

import { classifyInteractiveComponents } from '../src/interactive.classifier';
import { toInteractiveClassificationInput } from '../src/adapters/extraction.adapter';

describe('classification pipeline integration', () => {
  const designExtractorFixtures = path.join(
    __dirname,
    '..',
    '..',
    'design-extractor',
    'test',
    'fixtures',
  );

  it('runs extractDesign → adapter → classifyInteractiveComponents without live API', () => {
    const document = JSON.parse(
      fs.readFileSync(
        path.join(designExtractorFixtures, 'component-instance-overrides.json'),
        'utf-8',
      ),
    );

    const extraction = extractDesign({
      fileId: 'pipeline-file',
      targetNodeId: document.id,
      rootDocument: document,
    });

    expect(extraction.success).toBe(true);
    if (!extraction.success) {
      return;
    }

    const input = toInteractiveClassificationInput(extraction);
    const classification = classifyInteractiveComponents(input);

    expect(classification.success).toBe(true);
    if (!classification.success) {
      return;
    }

    expect(classification.dataset.fileId).toBe('pipeline-file');
    expect(Array.isArray(classification.dataset.classifiedComponents)).toBe(true);
    expect(Array.isArray(classification.dataset.formGroupings)).toBe(true);
  });
});
