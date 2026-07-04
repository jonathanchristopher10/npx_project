import type { Gender, Theme } from "@/lib/themes";

const IDENTITY_INSTRUCTION =
  "Recreate the same real person from the provided photo. Preserve their exact facial identity, features, skin tone, and approximate age. Keep the face clearly recognizable. Produce a single high-quality, photorealistic portrait. Do not add text, watermarks, or logos.";

export function buildPrompt(theme: Theme, gender: Gender): string {
  return `${theme.prompt[gender]}\n\n${IDENTITY_INSTRUCTION}`;
}
