import { classifyContentType } from './content/content-slice.helper';
import type { ContentClassificationContext } from '../types/classification-context.types';
import type { ContentClassificationSignal } from '../resolvers/content-conflict.resolver';

export function classifyChips(
  context: ContentClassificationContext,
): ContentClassificationSignal[] {
  return classifyContentType(context, 'chip');
}
