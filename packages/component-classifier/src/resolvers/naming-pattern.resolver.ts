import type { InteractiveComponentType } from '../types/classified-component.types';

const BUTTON_PATTERN = /\b(button|btn|cta|submit|primary[\s-]?action)\b/i;
const INPUT_PATTERN =
  /\b(text[\s-]?field|input|textfield|search|password|email[\s-]?field)\b/i;
const FORM_PATTERN = /\b(form|signup|sign[\s-]?up|login|checkout)\b/i;

function matchesPattern(
  value: string,
  pattern: RegExp,
): boolean {
  return pattern.test(value);
}

function resolveFromStrings(
  ...values: Array<string | undefined>
): InteractiveComponentType | null {
  let buttonMatch = false;
  let inputMatch = false;
  let formMatch = false;

  for (const value of values) {
    if (!value) {
      continue;
    }
    if (matchesPattern(value, BUTTON_PATTERN)) {
      buttonMatch = true;
    }
    if (matchesPattern(value, INPUT_PATTERN)) {
      inputMatch = true;
    }
    if (matchesPattern(value, FORM_PATTERN)) {
      formMatch = true;
    }
  }

  const matches: InteractiveComponentType[] = [];
  if (buttonMatch) {
    matches.push('button');
  }
  if (inputMatch) {
    matches.push('input_field');
  }
  if (formMatch) {
    matches.push('form');
  }

  if (matches.length !== 1) {
    return null;
  }

  return matches[0];
}

export function resolveNamingPattern(
  name: string,
  key?: string,
): InteractiveComponentType | null {
  return resolveFromStrings(name, key);
}

export { BUTTON_PATTERN, INPUT_PATTERN, FORM_PATTERN };
