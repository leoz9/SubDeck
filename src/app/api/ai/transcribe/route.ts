import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/ai-client";
import { getAuthenticatedAiConfig } from "@/lib/ai-config.server";
import { aiErrorResponse } from "@/lib/ai-route";
import { validateAiBaseUrl } from "@/lib/ai-url";
import { validateAudioUpload } from "@/lib/audio";

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    // A body that is not multipart form data is a client mistake, not an
    // upstream failure, so it must not surface as a 502.
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }
    validateAudioUpload(file);
    const { config } = await getAuthenticatedAiConfig();
    config.baseUrl = await validateAiBaseUrl(config.baseUrl, {
      allowDevelopmentLoopback: process.env.NODE_ENV === "development"
    });
    const text = await transcribeAudio(file, config);
    return NextResponse.json({ text });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("audio_")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return aiErrorResponse(error);
  }
}
