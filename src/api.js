/** Pollinations generation calls, paid by the visitor's connected key. */

import {
  IMAGE_MODEL,
  buildGenerationRequest,
  parseGameResponse,
  validateGame,
} from "./logic.js";

const BASE = "https://gen.pollinations.ai";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function readError(response) {
  const body = await response.json().catch(() => ({}));
  return (
    body?.error?.message ||
    body?.message ||
    `Request failed (${response.status})`
  );
}

function auth(key) {
  return { Authorization: `Bearer ${key}` };
}

/** Ask a text model to write a complete, self-contained game. */
export async function generateGame({ key, description }) {
  const request = buildGenerationRequest(description);
  const response = await fetch(`${BASE}/v1/chat/completions`, {
    method: "POST",
    headers: { ...auth(key), "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok)
    throw new ApiError(await readError(response), response.status);

  const body = await response.json();
  const text = body?.choices?.[0]?.message?.content ?? "";
  const result = validateGame(parseGameResponse(text));
  if (!result.ok)
    throw new Error(`${result.error} Try a different description.`);
  return result.game;
}

/** Optional title-screen art, rendered by a Pollinations image model. */
export async function generateCover({ key, description, seed = 42 }) {
  const prompt = [
    `Retro game cover art inspired by: ${description}.`,
    "Vivid colours, simple shapes, dramatic lighting, arcade poster feel.",
    "No words, no letters, no logo, no watermark, wide composition.",
  ].join(" ");
  const params = new URLSearchParams({
    model: IMAGE_MODEL,
    width: "960",
    height: "540",
    seed: String(seed),
    nologo: "true",
  });
  const response = await fetch(
    `${BASE}/image/${encodeURIComponent(prompt)}?${params}`,
    {
      headers: auth(key),
    },
  );
  if (!response.ok)
    throw new ApiError(await readError(response), response.status);
  return response.blob();
}
