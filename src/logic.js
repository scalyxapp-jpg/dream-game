/** Pure helpers shared by the browser app and `node --test`. */

export const TEXT_MODEL = "z-ai/glm-5.3-flash";
export const IMAGE_MODEL = "black-forest-labs/flux.1-schnell";
export const MAX_DESCRIPTION = 400;
export const MAX_GAME_HTML = 60000;

const SYSTEM_PROMPT = [
  "You write small, complete browser games as a single HTML document.",
  "Reply with one JSON object only, no prose and no Markdown fences.",
  'Shape: {"title":"...","controls":"...","html":"<!doctype html>..."}',
  "The html value must be a complete HTML document with a <canvas> and one inline <script>.",
  "It must work offline: no imports, no CDN links, no external URLs, no fetch, no audio files.",
  "Draw everything with Canvas 2D. Use requestAnimationFrame, keyboard and pointer input.",
  "Show a start screen, live score, and a restart key. End the game when the player loses or wins.",
  "Keep the whole html under 24000 characters. Escape newlines and quotes inside the JSON string.",
].join("\n");

/** Normalise a one-sentence description before it reaches a model or a URL. */
export function cleanDescription(value) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_DESCRIPTION);
}

/** Build the OpenAI-compatible request that writes the game. */
export function buildGenerationRequest(description, model = TEXT_MODEL) {
  return {
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          "Build this game:",
          cleanDescription(description),
          "Rules: keep it simple enough to run at 60 fps in an iframe, but make it a real game with a goal, feedback and replay.",
        ].join("\n"),
      },
    ],
    max_tokens: 16000,
    temperature: 0.7,
  };
}

/** Extract the first complete JSON object, ignoring braces inside strings. */
function firstJsonObject(text) {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, index + 1);
    }
  }
  return null;
}

/** Turn a model reply into a game candidate, tolerating prose around the JSON. */
export function parseGameResponse(text) {
  if (typeof text !== "string") return null;
  const json = firstJsonObject(text);
  if (!json) return null;
  try {
    const data = JSON.parse(json);
    if (!data || typeof data !== "object") return null;
    return {
      title: typeof data.title === "string" ? data.title : "",
      controls: typeof data.controls === "string" ? data.controls : "",
      html: typeof data.html === "string" ? data.html : "",
    };
  } catch {
    return null;
  }
}

/** Reject replies that cannot run as a safe, self-contained iframe game. */
export function validateGame(candidate) {
  if (!candidate || typeof candidate !== "object") {
    return { ok: false, error: "The model did not return a game." };
  }
  const html = typeof candidate.html === "string" ? candidate.html.trim() : "";
  if (!html) return { ok: false, error: "The game has no HTML." };
  if (html.length < 120)
    return { ok: false, error: "The game is too short to play." };
  if (html.length > MAX_GAME_HTML) {
    return { ok: false, error: "The game is too large to run here." };
  }
  if (!/<canvas\b/i.test(html)) {
    return { ok: false, error: "The game needs a <canvas> element." };
  }
  if (!/<script\b/i.test(html)) {
    return { ok: false, error: "The game needs an inline <script>." };
  }
  if (/<script[^>]+src\s*=/i.test(html) || /<iframe\b/i.test(html)) {
    return { ok: false, error: "Only self-contained games are allowed." };
  }
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, "");
  if (/https?:\/\//i.test(withoutComments)) {
    return {
      ok: false,
      error: "The game must not load anything from the web.",
    };
  }
  return {
    ok: true,
    game: {
      title: String(candidate.title || "Untitled game").slice(0, 120),
      controls: String(candidate.controls || "Arrows or WASD to play.").slice(
        0,
        200,
      ),
      html,
    },
  };
}

/** Shareable link: the description lives in the fragment, never on a server. */
export function encodeShare(description, base = "") {
  const params = new URLSearchParams();
  params.set("v", "1");
  params.set("d", cleanDescription(description));
  return `${base}#${params.toString()}`;
}

/** Read a description back from a share URL fragment. */
export function decodeShare(hash) {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw) return "";
  const params = new URLSearchParams(raw);
  if (params.get("v") !== "1") return "";
  return cleanDescription(params.get("d") || "");
}
