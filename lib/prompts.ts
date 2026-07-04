import type { Gender, Theme } from "@/lib/themes";

/** Shared framing + style so every generation has a consistent, on-brand look. */
const STYLE_INSTRUCTION =
  "Composition rules (keep these IDENTICAL for every generation so results look like a matching set): a vertical 3:4 portrait; frame the subject from roughly the waist up, centered, facing the camera, with a small margin of headroom and their eyes about one third from the top. The subject should occupy a similar portion of the frame each time. Style: photorealistic, shot like a promotional key-art still — soft cinematic key lighting, gentle depth of field, sharp focus on the face, rich detail, and a cohesive filmic color grade. Fill the frame edge to edge with no borders, letterboxing, captions, or on-image text.";

const IDENTITY_INSTRUCTION =
  "Recreate the same real person from the provided photo. Preserve their exact facial identity, features, skin tone, and approximate age so the face stays clearly recognizable. Output a single image and do not add any text, watermarks, or logos.";

export function buildPrompt(theme: Theme, gender: Gender): string {
  return `${theme.prompt[gender]}\n\n${STYLE_INSTRUCTION}\n\n${IDENTITY_INSTRUCTION}`;
}
