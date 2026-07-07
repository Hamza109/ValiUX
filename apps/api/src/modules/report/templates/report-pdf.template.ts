import type { ReportDetail } from "@ux-validator/shared-types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function listItems(items: unknown[]): string {
  if (items.length === 0) {
    return "<p>None identified.</p>";
  }
  return `<ul>${items.map((item) => `<li>${escapeHtml(String(item))}</li>`).join("")}</ul>`;
}

export function buildReportPdfHtml(detail: ReportDetail): string {
  const scores = detail.scores
    .map(
      (score) => `<li>${escapeHtml(score.scoreType)}: ${score.scoreValue}</li>`,
    )
    .join("");

  const findings = detail.findings
    .map(
      (finding) => `
        <article>
          <h3>${escapeHtml(finding.title)} <small>(${escapeHtml(finding.severity)})</small></h3>
          <p>${escapeHtml(finding.description)}</p>
          <p><strong>Recommendation:</strong> ${escapeHtml(finding.recommendation)}</p>
        </article>
      `,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>UX Validation Report</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111; margin: 40px; }
    h1, h2 { color: #1f2937; }
    section { margin-bottom: 24px; }
    article { border: 1px solid #e5e7eb; padding: 12px; margin-bottom: 12px; }
  </style>
</head>
<body>
  <h1>UX Validation Report</h1>
  <p>Report ID: ${escapeHtml(detail.id)}</p>
  <p>Generated: ${escapeHtml(new Date(detail.createdAt).toLocaleString())}</p>

  <section><h2>Executive Summary</h2><p>${escapeHtml(detail.executiveSummary)}</p></section>
  <section><h2>Scores</h2><ul>${scores}</ul></section>
  <section><h2>Strengths</h2>${listItems(detail.strengths)}</section>
  <section><h2>Improvement Areas</h2>${listItems(detail.improvementAreas)}</section>
  <section><h2>Detected Issues</h2>${findings || "<p>No issues detected.</p>"}</section>
  <section><h2>Recommendations</h2>${listItems(detail.recommendations)}</section>
  <section><h2>Component Analysis</h2>${listItems(detail.componentAnalysis)}</section>
  <section><h2>Validation Summary</h2><pre>${escapeHtml(JSON.stringify(detail.validationSummary, null, 2))}</pre></section>
</body>
</html>`;
}
