# Dream Game

Describe a game in one sentence. Pollinations writes a complete, playable browser game that runs in a sandbox and can be shared by URL.

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

**[Play it →](https://scalyxapp-jpg.github.io/dream-game/)**

## Submission copy

**Name:** Dream Game

**Description (152 chars):** Describe a game in one sentence and get a playable canvas game written by Pollinations text models. Share it by URL; visitors pay from their own Pollen.

**Category:** games · **Platform:** web · **Language:** en · **Quest:** #20021

## How it works

1. Visitors connect with **Connect Pollinations**: Bring Your Own Pollen device flow against `enter.pollinations.ai`. The scoped `sk_` key is kept in `sessionStorage` for that tab only — no key, app key or secret lives in this repo.
2. `POST https://gen.pollinations.ai/v1/chat/completions` asks a text model for `{title, controls, html}` where `html` is a self-contained canvas game.
3. The reply is parsed and validated, then loaded into an iframe with `sandbox="allow-scripts"` so the generated code is isolated from the page.
4. Optionally, `GET https://gen.pollinations.ai/image/{prompt}` paints cover art. Both calls use the visitor's key and budget.
5. The description is stored in the URL fragment (`#v=1&d=…`). Opening a shared link restores the idea; pressing the button generates the game again on the visitor's own balance.

A small offline sample game ("Star Catch") is playable before sign-in so the app can be tried without spending Pollen.

## Run locally

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/`. No build step, no npm dependencies.

## Test

```bash
node --test
```

Tests cover prompt building, reply parsing, game validation and share-link encode/decode.

## Files

- `index.html`, `styles.css` — page and layout.
- `src/logic.js` — pure helpers shared with tests.
- `src/auth.js` — BYOP device flow and session key handling.
- `src/api.js` — Pollinations text and image calls.
- `src/app.js` — UI wiring and the sandboxed game stage.
- `src/sample-game.js` — offline sample game.

## License

MIT
