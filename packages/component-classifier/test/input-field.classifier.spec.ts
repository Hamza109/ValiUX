import { classifyInputFields } from '../src/classifiers/input-field.classifier';
import { loadClassificationFixture } from './helpers/load-fixture';

describe('classifyInputFields', () => {
  it('classifies TextField and Input instances', () => {
    const input = loadClassificationFixture('input-field-instances.json');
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

    const signals = classifyInputFields(context);
    expect(signals).toHaveLength(2);
    expect(signals.map((signal) => signal.nodeId).sort()).toEqual([
      '102:1100',
      '102:1200',
    ]);
    expect(signals.every((signal) => signal.componentType === 'input_field')).toBe(
      true,
    );
  });
});
