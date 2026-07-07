import { classifyButtons } from '../src/classifiers/button.classifier';
import { loadClassificationFixture } from './helpers/load-fixture';

describe('classifyButtons', () => {
  it('classifies design-system button instances', () => {
    const input = loadClassificationFixture('button-component-instances.json');
    const context = {
      hierarchy: input.hierarchy,
      nodeById: new Map(input.hierarchy.nodes.map((node) => [node.id, node])),
      definitionByComponentId: new Map(
        input.variablesComponents.definitions.map((definition) => [
          definition.componentNodeId,
          definition,
        ]),
      ),
      instances: input.variablesComponents.instances,
    };

    const signals = classifyButtons(context);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toMatchObject({
      nodeId: '100:1100',
      componentType: 'button',
      classificationMethod: 'instance_match',
      componentId: '100:3000',
    });
  });

  it('classifies heuristic-named button frames', () => {
    const input = loadClassificationFixture('heuristic-named-buttons.json');
    const context = {
      hierarchy: input.hierarchy,
      nodeById: new Map(input.hierarchy.nodes.map((node) => [node.id, node])),
      definitionByComponentId: new Map(),
      instances: input.variablesComponents.instances,
    };

    const signals = classifyButtons(context);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toMatchObject({
      nodeId: '101:1100',
      componentType: 'button',
      classificationMethod: 'heuristic',
    });
  });
});
