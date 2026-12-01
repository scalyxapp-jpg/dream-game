import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_DESCRIPTION,
  buildGenerationRequest,
  cleanDescription,
  decodeShare,
  encodeShare,
  parseGameResponse,
  validateGame,
} from "../src/logic.js";

const html = `<!doctype html><html><body style="margin:0">
<canvas id="game" width="640" height="360"></canvas>
<script>
const c = document.getElementById("game"), g = c.getContext("2d");
let x = 10;
function frame() { g.clearRect(0,0,640,360); g.fillRect(x++,50,20,20); requestAnimationFrame(frame); }
frame();
</script></body></html>`;

test("cleanDescription trims, collapses whitespace and caps length", () => {
  assert.equal(cleanDescription("  a\n\t b   "), "a b");
  assert.equal(cleanDescription("x\u0000y"), "x y");
  assert.equal(cleanDescription(null), "");
  assert.equal(
    cleanDescription("a".repeat(MAX_DESCRIPTION + 50)).length,
    MAX_DESCRIPTION,
  );
});

test("buildGenerationRequest asks for a self-contained JSON game", () => {
  const body = buildGenerationRequest("a frog that collects flies");
  assert.equal(body.model, "z-ai/glm-5.3-flash");
  assert.match(body.messages[0].content, /JSON object only/);
  assert.match(body.messages[0].content, /<canvas>/);
  assert.match(body.messages[1].content, /a frog that collects flies/);
  assert.doesNotThrow(() => JSON.stringify(body));
  assert.equal(
    buildGenerationRequest(123).messages[1].content.includes("123"),
    false,
  );
});

test("parseGameResponse reads JSON from prose and keeps braces inside html", () => {
  const reply = `Here is the game:\n\`\`\`json\n${JSON.stringify({ title: "Frog", controls: "Arrows", html })}\n\`\`\`\nEnjoy!`;
  const game = parseGameResponse(reply);
  assert.equal(game.title, "Frog");
  assert.equal(game.controls, "Arrows");
  assert.equal(game.html, html);
  assert.equal(parseGameResponse("no json here"), null);
  assert.equal(parseGameResponse('{"title": broken'), null);
});

test("validateGame accepts a playable document and supplies defaults", () => {
  const result = validateGame({ title: "", controls: "", html });
  assert.equal(result.ok, true);
  assert.equal(result.game.title, "Untitled game");
  assert.equal(result.game.controls, "Arrows or WASD to play.");
  assert.equal(result.game.html, html);
});

test("validateGame rejects empty, short and non-game replies", () => {
  assert.equal(validateGame(null).ok, false);
  assert.equal(validateGame({ html: "" }).ok, false);
  assert.equal(
    validateGame({ html: "<html><body>hello</body></html>" }).ok,
    false,
  );
  assert.equal(validateGame({ html: "a".repeat(60001) }).ok, false);
  assert.equal(
    validateGame({ html: html.replace("<canvas", "<div") }).ok,
    false,
  );
  assert.equal(
    validateGame({ html: html.replace(/<script[\s\S]*<\/script>/, "") }).ok,
    false,
  );
});

test("validateGame rejects remote dependencies", () => {
  assert.equal(
    validateGame({
      html: html.replace(
        "<script",
        '<script src="https://cdn.example.com/game.js"></script><script',
      ),
    }).ok,
    false,
  );
  assert.equal(
    validateGame({ html: html + '<iframe src="/other"></iframe>' }).ok,
    false,
  );
  assert.equal(
    validateGame({
      html: html.replace(
        "const c =",
        'const c = "https://example.com"; const d =',
      ),
    }).ok,
    false,
  );
  assert.equal(
    validateGame({ html: `<!-- https://example.com -->${html}` }).ok,
    true,
  );
});

test("share links round-trip unicode and URL punctuation", () => {
  const description = "A frog's + adventure & friends #1 🪰";
  const link = encodeShare(description, "https://example.test/game/");
  assert.equal(link.startsWith("https://example.test/game/#v=1&d="), true);
  assert.equal(decodeShare(link.slice(link.indexOf("#"))), description);
  assert.equal(decodeShare(""), "");
  assert.equal(decodeShare("#v=2&d=hello"), "");
  assert.equal(decodeShare("#v=1&d="), "");
});
