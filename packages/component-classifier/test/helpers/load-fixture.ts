import * as fs from 'fs';
import * as path from 'path';

import type { HierarchyNode, LayoutEntry, MediaEntry } from '@ux-validator/design-extractor';

import type { InteractiveClassificationInput } from '../../src/types/interactive-classification.types';
import type { NavigationClassificationInput } from '../../src/types/navigation-classification.types';
import type { ContentClassificationInput } from '../../src/types/content-classification.types';
import {
  buildClassificationInput,
  buildHierarchy,
  buildVariablesComponents,
} from '../helpers/build-classification-input';

interface FixtureShape {
  rootNodeId: string;
  instances: InteractiveClassificationInput['variablesComponents']['instances'];
  definitions: InteractiveClassificationInput['variablesComponents']['definitions'];
  hierarchyNodes: HierarchyNode[];
  layoutEntries?: LayoutEntry[];
  mediaEntries?: MediaEntry[];
}

const fixturesDir = path.join(__dirname, '..', 'fixtures');

function parseFixture(name: string): FixtureShape {
  return JSON.parse(
    fs.readFileSync(path.join(fixturesDir, name), 'utf-8'),
  ) as FixtureShape;
}

export function loadClassificationFixture(name: string): InteractiveClassificationInput {
  const fixture = parseFixture(name);
  const hierarchy = buildHierarchy(fixture.rootNodeId, fixture.hierarchyNodes);
  return buildClassificationInput(hierarchy, fixture.instances, fixture.definitions);
}

export function loadNavigationFixture(name: string): NavigationClassificationInput {
  const fixture = parseFixture(name);
  const hierarchy = buildHierarchy(fixture.rootNodeId, fixture.hierarchyNodes);
  const variablesComponents = buildVariablesComponents(
    fixture.rootNodeId,
    fixture.instances,
    fixture.definitions,
  );

  return {
    fileId: hierarchy.fileId,
    rootNodeId: hierarchy.rootNodeId,
    hierarchyRootNodeId: hierarchy.rootNodeId,
    hierarchy,
    variablesComponents,
    ...(fixture.layoutEntries
      ? {
          layout: {
            fileId: hierarchy.fileId,
            rootNodeId: hierarchy.rootNodeId,
            hierarchyRootNodeId: hierarchy.rootNodeId,
            entries: fixture.layoutEntries,
            extractedAt: '2026-07-06T00:00:00.000Z',
          },
        }
      : {}),
  };
}

export function loadContentFixture(name: string): ContentClassificationInput {
  const fixture = parseFixture(name);
  const hierarchy = buildHierarchy(fixture.rootNodeId, fixture.hierarchyNodes);
  const variablesComponents = buildVariablesComponents(
    fixture.rootNodeId,
    fixture.instances,
    fixture.definitions,
  );

  return {
    fileId: hierarchy.fileId,
    rootNodeId: hierarchy.rootNodeId,
    hierarchyRootNodeId: hierarchy.rootNodeId,
    hierarchy,
    variablesComponents,
    media: {
      fileId: hierarchy.fileId,
      rootNodeId: hierarchy.rootNodeId,
      hierarchyRootNodeId: hierarchy.rootNodeId,
      entries: fixture.mediaEntries ?? [],
      extractedAt: '2026-07-06T00:00:00.000Z',
    },
    ...(fixture.layoutEntries
      ? {
          layout: {
            fileId: hierarchy.fileId,
            rootNodeId: hierarchy.rootNodeId,
            hierarchyRootNodeId: hierarchy.rootNodeId,
            entries: fixture.layoutEntries,
            extractedAt: '2026-07-06T00:00:00.000Z',
          },
        }
      : {}),
  };
}
