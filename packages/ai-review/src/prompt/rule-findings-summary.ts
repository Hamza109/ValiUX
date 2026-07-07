import type { RuleFinding } from '@ux-validator/rule-engine';

export function summarizeRuleFindings(ruleFindings: RuleFinding[]): string {
  if (ruleFindings.length === 0) {
    return 'ruleFindings: none — no deterministic rule violations were detected.';
  }

  const lines = ruleFindings.slice(0, 40).map((finding) => {
    const nodeId = finding.componentRef.nodeId;
    return `- [${finding.category}] ${finding.severity} ${finding.ruleId} @ ${nodeId}: ${finding.title} — ${finding.description}`;
  });

  if (ruleFindings.length > 40) {
    lines.push(`... and ${ruleFindings.length - 40} more rule findings`);
  }

  return ['ruleFindings:', ...lines].join('\n');
}
