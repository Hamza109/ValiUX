import { fetchFigmaFileNodes } from "@ux-validator/figma-connector";
import { readFileSync } from "fs";
import { join } from "path";
import type { TokenResolver } from "../../services/token-resolver";
import type {
  PipelineContext,
  PipelineStage,
  StageResult,
} from "../pipeline.types";
import { mapFigmaError } from "../utils/error-mapper";

export class FigmaFetchStage implements PipelineStage {
  readonly name = "figma_fetch" as const;

  constructor(private readonly tokenResolver: TokenResolver) {}

  async execute(ctx: PipelineContext): Promise<StageResult> {
    try {
      const token = await this.tokenResolver.resolveToken(ctx.userId);
      if (!token) {
        return {
          ok: false,
          errorCode: "FIGMA_AUTH_FAILED",
          errorMessage: "Figma connection is not available for this user.",
        };
      }

      ctx.token = token;

      if (process.env.FIGMA_CONNECTOR_MOCK === "true") {
        const fixturePath = join(
          __dirname,
          "../../../test/fixtures/typical-frame-nodes.json",
        );
        ctx.figmaNodesResponse = JSON.parse(readFileSync(fixturePath, "utf-8"));
        delete ctx.token;
        return { ok: true };
      }

      const figmaApiBaseUrl =
        process.env.FIGMA_API_BASE_URL?.replace(/\/$/, "") ??
        "https://api.figma.com";

      ctx.figmaNodesResponse = await fetchFigmaFileNodes(
        token,
        ctx.figmaFileId,
        [ctx.figmaNodeId],
        {
          baseUrl: figmaApiBaseUrl,
          maxRetries: 3,
          retryDelayMs: 500,
        },
      );

      delete ctx.token;
      return { ok: true };
    } catch (error) {
      const mapped = mapFigmaError(error);
      return { ok: false, ...mapped };
    }
  }
}
