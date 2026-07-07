import {
  attachFormGroupIds,
  resolveFormGroupings,
} from '../src/classifiers/form-grouping.classifier';
import type { ClassifiedComponent } from '../src/types/classified-component.types';
import { loadClassificationFixture } from './helpers/load-fixture';
import { classifyInteractiveComponents } from '../src/interactive.classifier';

describe('resolveFormGroupings', () => {
  it('creates form grouping with submit button association', () => {
    const input = loadClassificationFixture('form-with-submit.json');
    const result = classifyInteractiveComponents(input);

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.dataset.formGroupings).toHaveLength(1);
    expect(result.dataset.formGroupings[0]).toMatchObject({
      formGroupId: 'form:104:1100',
      containerNodeId: '104:1100',
      memberNodeIds: ['104:1110', '104:1120'],
      buttonNodeId: '104:1130',
      name: 'Login Form',
    });
  });

  it('does not create grouping for isolated single input', () => {
    const input = loadClassificationFixture('isolated-single-input.json');
    const result = classifyInteractiveComponents(input);

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.dataset.formGroupings).toHaveLength(0);
    expect(
      result.dataset.classifiedComponents.filter(
        (component) => component.componentType === 'input_field',
      ),
    ).toHaveLength(1);
  });

  it('uses nearest ancestor for nested containers', () => {
    const input = loadClassificationFixture('nested-form-containers.json');
    const result = classifyInteractiveComponents(input);

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.dataset.formGroupings).toHaveLength(1);
    expect(result.dataset.formGroupings[0].containerNodeId).toBe('107:1200');
  });

  it('attaches formGroupId to member input fields', () => {
    const components: ClassifiedComponent[] = [
      {
        nodeId: '1:1',
        componentType: 'input_field',
        name: 'Email',
        parentNodeId: '1:0',
        classificationMethod: 'instance_match',
      },
      {
        nodeId: '1:2',
        componentType: 'input_field',
        name: 'Password',
        parentNodeId: '1:0',
        classificationMethod: 'instance_match',
      },
    ];

    const groupings = resolveFormGroupings(components, {
      fileId: 'f',
      rootNodeId: '1:0',
      nodes: [
        {
          id: '1:0',
          name: 'Form',
          type: 'FRAME',
          parentId: null,
          childIds: ['1:1', '1:2'],
          depth: 0,
        },
        {
          id: '1:1',
          name: 'Email',
          type: 'FRAME',
          parentId: '1:0',
          childIds: [],
          depth: 1,
        },
        {
          id: '1:2',
          name: 'Password',
          type: 'FRAME',
          parentId: '1:0',
          childIds: [],
          depth: 1,
        },
      ],
      extractedAt: '2026-07-06T00:00:00.000Z',
    });

    const attached = attachFormGroupIds(components, groupings);
    expect(attached[0].formGroupId).toBe('form:1:0');
    expect(attached[1].formGroupId).toBe('form:1:0');
  });
});
