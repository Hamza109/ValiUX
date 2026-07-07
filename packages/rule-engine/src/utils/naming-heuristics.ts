import type { InferredRole } from '../types/typography-rule.types';

const HEADING_PATTERN = /\b(heading|title|h[1-6]|header)\b/i;
const SUBTITLE_PATTERN = /\b(subtitle|subheading|sub-title)\b/i;
const CAPTION_PATTERN = /\b(caption|footnote|fine\s*print)\b/i;
const LABEL_PATTERN = /\b(label|tag|badge)\b/i;
const BODY_PATTERN = /\b(body|paragraph|copy|description|text)\b/i;

export function inferRoleFromName(name: string): InferredRole | undefined {
  if (HEADING_PATTERN.test(name)) {
    return 'heading';
  }
  if (SUBTITLE_PATTERN.test(name)) {
    return 'heading';
  }
  if (CAPTION_PATTERN.test(name)) {
    return 'caption';
  }
  if (LABEL_PATTERN.test(name)) {
    return 'label';
  }
  if (BODY_PATTERN.test(name)) {
    return 'body';
  }
  return undefined;
}
