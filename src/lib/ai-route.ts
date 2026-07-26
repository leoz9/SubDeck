import { NextResponse } from "next/server";
import { AiServiceError } from "@/lib/ai-client";

export function aiErrorResponse(error: unknown) {
  const code =
    error instanceof AiServiceError
      ? error.code
      : error instanceof Error && error.message === "not_configured"
        ? "not_configured"
        : "upstream_error";
  const status =
    code === "not_configured" ? 409 :
    code === "unauthorized" ? 401 :
    code === "rate_limited" ? 429 :
    code === "invalid_response" ? 502 : 502;
  return NextResponse.json({ error: code, requestId: crypto.randomUUID() }, { status });
}
