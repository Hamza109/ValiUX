import { classifyNavigationType } from './navigation/navigation-slice.helper';
import type { NavigationClassificationContext } from '../types/classification-context.types';
import type { NavigationClassificationSignal } from '../resolvers/navigation-conflict.resolver';

export function classifyTabs(
  context: NavigationClassificationContext,
): NavigationClassificationSignal[] {
  return classifyNavigationType(context, 'tab');
}
