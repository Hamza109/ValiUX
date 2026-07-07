import { classifyComponents } from '../src/classifiers/component.classifier';
import {
  loadClassificationFixture,
  loadContentFixture,
  loadNavigationFixture,
} from './helpers/load-fixture';

describe('classifyComponents', () => {
  it('chains interactive, navigation, and content slices', () => {
    const interactive = loadClassificationFixture('mixed-all-slices.json');
    const navigation = loadNavigationFixture('mixed-all-slices.json');
    const content = loadContentFixture('mixed-all-slices.json');
    const result = classifyComponents({ interactive, navigation, content });

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(
      result.dataset.interactive.classifiedComponents.some(
        (component) => component.componentType === 'button',
      ),
    ).toBe(true);
    expect(
      result.dataset.navigation.classifiedComponents.some(
        (component) => component.componentType === 'nav_bar',
      ),
    ).toBe(true);
    expect(
      result.dataset.content.classifiedComponents.some(
        (component) => component.componentType === 'list',
      ),
    ).toBe(true);
  });

  it('propagates validation errors from interactive slice', () => {
    const interactive = loadClassificationFixture('button-component-instances.json');
    const navigation = loadNavigationFixture('nav-bar-instances.json');
    const content = loadContentFixture('list-instances.json');
    const result = classifyComponents({
      interactive: {
        ...interactive,
        hierarchy: { ...interactive.hierarchy, nodes: [] },
      },
      navigation,
      content,
    });

    expect(result.success).toBe(false);
  });

  it('propagates validation errors from content slice', () => {
    const interactive = loadClassificationFixture('button-component-instances.json');
    const navigation = loadNavigationFixture('nav-bar-instances.json');
    const content = loadContentFixture('list-instances.json');
    const result = classifyComponents({
      interactive,
      navigation,
      content: {
        ...content,
        hierarchy: { ...content.hierarchy, nodes: [] },
      },
    });

    expect(result.success).toBe(false);
  });
});
