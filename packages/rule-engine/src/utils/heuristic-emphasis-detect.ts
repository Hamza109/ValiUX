import type { ColorDataset } from '@ux-validator/design-extractor';
import type { HeuristicRuleConfig } from '../types/heuristic-rule.types';

export function isPrimaryActionName(name: string): boolean {
  const normalized = name.toLowerCase();
  return /\b(primary|submit|cta|main|save|continue)\b/.test(normalized);
}

function fillHex(nodeId: string, colors?: ColorDataset): string | undefined {
  return colors?.entries.find((entry) => entry.nodeId === nodeId && entry.usage === 'fill')?.color
    ?.hex;
}

function isWarningHue(hex: string): boolean {
  const normalized = hex.replace('#', '').toLowerCase();
  if (normalized.length < 6) {
    return false;
  }

  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return red > 170 && green < 120 && blue < 120;
}

export function hasWarningVisualTreatment(
  nodeId: string,
  name: string,
  colors: ColorDataset | undefined,
  config: HeuristicRuleConfig,
): boolean {
  const normalizedName = name.toLowerCase();
  if (config.warningColorRoles.some((role) => normalizedName.includes(role.toLowerCase()))) {
    return true;
  }

  const hex = fillHex(nodeId, colors);
  return hex ? isWarningHue(hex) : false;
}

export function hasFilledAffordance(nodeId: string, colors?: ColorDataset): boolean {
  return Boolean(fillHex(nodeId, colors));
}

export function isEmphasisHeading(name: string): boolean {
  const normalized = name.toLowerCase();
  return /\b(heading|title|h[1-6]|header)\b/.test(normalized);
}
