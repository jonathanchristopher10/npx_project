import { GoogleGenAI } from "@google/genai";

export const IMAGE_MODEL = "gemini-2.5-flash-image";

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

export type GeneratedImage = { base64: string; mimeType: string };

/**
 * Send a selfie + prompt to Gemini 2.5 Flash Image ("Nano Banana") and return
 * the first generated image. Throws on failure or if no image is returned
 * (e.g. blocked by safety filters).
 */
export async function generatePersona(
  selfieBase64: string,
  selfieMimeType: string,
  prompt: string,
): Promise<GeneratedImage> {
  const ai = getClient();

  let response;
  try {
    response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { data: selfieBase64, mimeType: selfieMimeType } },
            { text: prompt },
          ],
        },
      ],
      // Portrait output so the result natively fills a phone screen.
      config: { imageConfig: { aspectRatio: "3:4" } },
    });
  } catch (err) {
    // Normalize common Gemini API failures into stable codes for the route.
    const status = (err as { status?: number })?.status;
    const msg = err instanceof Error ? err.message : String(err);
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      throw new Error("QUOTA");
    }
    if (status === 401 || status === 403 || /API key|permission/i.test(msg)) {
      throw new Error("AUTH");
    }
    throw err;
  }

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        base64: part.inlineData.data,
        mimeType: part.inlineData.mimeType ?? "image/png",
      };
    }
  }

  throw new Error("NO_IMAGE");
}
