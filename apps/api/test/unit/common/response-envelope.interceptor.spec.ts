import { of, lastValueFrom } from "rxjs";
import { StreamableFile } from "@nestjs/common";
import { ResponseEnvelopeInterceptor } from "../../../src/common/interceptors/response-envelope.interceptor";

describe("ResponseEnvelopeInterceptor", () => {
  const interceptor = new ResponseEnvelopeInterceptor();

  it("wraps JSON payloads in the success envelope", async () => {
    const result = await lastValueFrom(
      interceptor.intercept({} as never, {
        handle: () => of({ id: "report-1" }),
      }),
    );

    expect(result).toMatchObject({
      success: true,
      data: { id: "report-1" },
    });
  });

  it("does not wrap StreamableFile binary responses", async () => {
    const file = new StreamableFile(Buffer.from("%PDF-1.4"), {
      type: "application/pdf",
    });

    const result = await lastValueFrom(
      interceptor.intercept({} as never, {
        handle: () => of(file),
      }),
    );

    expect(result).toBe(file);
  });
});
