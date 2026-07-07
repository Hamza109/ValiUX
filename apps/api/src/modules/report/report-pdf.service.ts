import PDFDocument from "pdfkit";
import type { ReportDetail } from "@ux-validator/shared-types";
import { Injectable, InternalServerErrorException } from "@nestjs/common";

@Injectable()
export class ReportPdfService {
  async generate(detail: ReportDetail): Promise<Buffer> {
    try {
      return await this.renderPdf(detail);
    } catch {
      throw new InternalServerErrorException({
        code: "PDF_EXPORT_FAILED",
        message: "PDF export failed. Please try again later.",
      });
    }
  }

  private renderPdf(detail: ReportDetail): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc.fontSize(20).text("UX Validation Report", { underline: true });
      doc.moveDown();
      doc.fontSize(10).fillColor("#555").text(`Report ID: ${detail.id}`);
      doc.text(`Generated: ${new Date(detail.createdAt).toLocaleString()}`);
      doc.moveDown();

      this.writeSection(doc, "Executive Summary", detail.executiveSummary);

      doc.fontSize(14).fillColor("#000").text("UX Scores");
      doc.moveDown(0.5);
      for (const score of detail.scores) {
        doc.fontSize(11).text(`${score.scoreType}: ${score.scoreValue}`);
      }
      doc.moveDown();

      this.writeListSection(
        doc,
        "Strengths",
        detail.strengths.map((item) => String(item)),
      );
      this.writeListSection(
        doc,
        "Improvement Areas",
        detail.improvementAreas.map((item) => String(item)),
      );

      doc.fontSize(14).fillColor("#000").text("Detected Issues");
      doc.moveDown(0.5);
      if (detail.findings.length === 0) {
        doc.fontSize(11).text("No issues detected.");
      } else {
        for (const finding of detail.findings) {
          doc
            .fontSize(12)
            .fillColor("#000")
            .text(`${finding.severity.toUpperCase()} — ${finding.title}`);
          doc.fontSize(10).fillColor("#333").text(finding.description);
          doc.fontSize(10).text(`Recommendation: ${finding.recommendation}`);
          doc.moveDown(0.5);
        }
      }
      doc.moveDown();

      this.writeListSection(
        doc,
        "Recommendations",
        detail.recommendations.map((item) => String(item)),
      );

      doc.fontSize(14).fillColor("#000").text("Component Analysis");
      doc.moveDown(0.5);
      if (detail.componentAnalysis.length === 0) {
        doc.fontSize(11).text("No component analysis available.");
      } else {
        for (const item of detail.componentAnalysis) {
          doc.fontSize(11).text(JSON.stringify(item));
        }
      }
      doc.moveDown();

      doc.fontSize(14).fillColor("#000").text("Validation Summary");
      doc.moveDown(0.5);
      doc.fontSize(10).text(JSON.stringify(detail.validationSummary, null, 2));

      doc.end();
    });
  }

  private writeSection(
    doc: InstanceType<typeof PDFDocument>,
    title: string,
    body: string,
  ): void {
    doc.fontSize(14).fillColor("#000").text(title);
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor("#333").text(body);
    doc.moveDown();
  }

  private writeListSection(
    doc: InstanceType<typeof PDFDocument>,
    title: string,
    items: string[],
  ): void {
    if (items.length === 0) {
      return;
    }
    doc.fontSize(14).fillColor("#000").text(title);
    doc.moveDown(0.5);
    for (const item of items) {
      doc.fontSize(11).fillColor("#333").text(`• ${item}`);
    }
    doc.moveDown();
  }
}
