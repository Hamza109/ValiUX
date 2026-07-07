import { classifyNavigationType } from './navigation/navigation-slice.helper';
import type { NavigationClassificationContext } from '../types/classification-context.types';
import type { NavigationClassificationSignal } from '../resolvers/navigation-conflict.resolver';

export function classifyDialogs(
  context: NavigationClassificationContext,
): NavigationClassificationSignal[] {
  return classifyNavigationType(context, 'dialog');
}
