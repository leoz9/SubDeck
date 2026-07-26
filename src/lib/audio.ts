export const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
export const MAX_RECORDING_MS = 120_000;

const supportedAudioTypes = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav"
]);

export type AudioUpload = {
  size: number;
  type: string;
  name?: string;
};

export function validateAudioUpload(file: AudioUpload): void {
  if (file.size <= 0) {
    throw new Error("audio_empty");
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("audio_too_large");
  }
  if (!supportedAudioTypes.has(file.type.split(";")[0])) {
    throw new Error("audio_unsupported");
  }
}
