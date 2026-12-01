import { ApiError, generateCover, generateGame } from "./api.js";
import {
  fetchBalance,
  forgetKey,
  pollDeviceCode,
  readKey,
  requestDeviceCode,
  saveKey,
} from "./auth.js";
import { decodeShare, encodeShare } from "./logic.js";
import { sampleGame } from "./sample-game.js";

const $ = (selector) => document.querySelector(selector);
const ui = {
  connect: $("#connect-button"),
  disconnect: $("#disconnect-button"),
  keyState: $("#key-state"),
  devicePanel: $("#device-panel"),
  deviceLink: $("#device-link"),
  deviceCode: $("#device-code"),
  deviceStatus: $("#device-status"),
  deviceCancel: $("#device-cancel"),
  form: $("#dream-form"),
  description: $("#description"),
  examples: $("#examples"),
  withArt: $("#with-art"),
  generate: $("#generate-button"),
  status: $("#status"),
  frame: $("#game-frame"),
  frameWrap: $(".frame-wrap"),
  title: $("#game-title"),
  controls: $("#game-controls"),
  badge: $("#game-badge"),
  coverWrap: $("#cover-wrap"),
  cover: $("#cover"),
  restart: $("#restart-button"),
  share: $("#share-button"),
};

const examples = [
  "A frog hops across lanes collecting flies, avoid trucks, three lives",
  "A tiny submarine collects pearls while dodging mines in a cave",
  "Catch falling stars with a paddle, avoid grey meteors",
  "Guide a paper boat through rapids to the finish, with a timer",
];

const state = {
  key: readKey(),
  game: sampleGame,
  description: sampleGame.description,
  coverUrl: "",
  device: null,
};

function setStatus(element, message, { error = false } = {}) {
  element.textContent = message;
  element.classList.toggle("error", error);
}

function showGame(game, { description, coverUrl = "", sample = false } = {}) {
  if (state.coverUrl) URL.revokeObjectURL(state.coverUrl);
  state.coverUrl = coverUrl;
  state.game = game;
  state.description = description || "";
  ui.title.textContent = game.title;
  ui.controls.textContent = game.controls;
  ui.badge.textContent = sample ? "Offline sample" : "Made by Pollinations";
  ui.frame.srcdoc = game.html;
  ui.coverWrap.hidden = !coverUrl;
  if (coverUrl) ui.cover.src = coverUrl;
  ui.share.disabled = !state.description;
}

async function applyKey(key) {
  state.key = key || "";
  ui.connect.hidden = Boolean(state.key);
  ui.disconnect.hidden = !state.key;
  if (!state.key) {
    ui.keyState.textContent =
      "Sign in to spend your own Pollen. No key is stored on our site.";
    return;
  }
  ui.keyState.textContent = "Connected. Your Pollen pays for every request.";
  try {
    const balance = await fetchBalance(state.key);
    if (Number.isFinite(balance)) {
      ui.keyState.textContent = `Connected · ${balance.toFixed(2)} Pollen in this budget.`;
    }
  } catch {
    // Balance is a nicety; a failed call must not block generation.
  }
}

function cancelDevice(message = "Connect cancelled.") {
  if (!state.device) return;
  clearTimeout(state.device.timer);
  state.device = null;
  ui.devicePanel.hidden = true;
  setStatus(ui.status, message);
}

async function poll(device) {
  if (state.device !== device || device.cancelled) return;
  try {
    const result = await pollDeviceCode(device.code);
    if (state.device !== device) return;
    if (result.key) {
      clearTimeout(device.timer);
      state.device = null;
      ui.devicePanel.hidden = true;
      saveKey(result.key);
      await applyKey(result.key);
      setStatus(ui.status, "Connected. Describe a game and press Dream it up.");
      return;
    }
    if (result.error === "authorization_pending") {
      setStatus(ui.deviceStatus, "Waiting for your approval…");
    } else if (result.error === "slow_down") {
      device.delay = Math.min(15000, device.delay + 5000);
      setStatus(ui.deviceStatus, "Waiting a little longer…");
    } else if (result.error === "expired_token") {
      cancelDevice("That code expired. Please connect again.");
      return;
    } else if (result.error === "access_denied") {
      cancelDevice("Access denied. Nothing was charged.");
      return;
    } else {
      throw new Error(result.description || result.error);
    }
    device.timer = setTimeout(() => poll(device), device.delay);
  } catch (error) {
    clearTimeout(device.timer);
    state.device = null;
    ui.devicePanel.hidden = true;
    setStatus(ui.status, error.message, { error: true });
  }
}

async function startDeviceFlow() {
  ui.connect.disabled = true;
  setStatus(ui.status, "Starting Pollinations sign-in…");
  try {
    const code = await requestDeviceCode();
    const device = {
      code: code.deviceCode,
      delay: code.interval * 1000,
      timer: 0,
      cancelled: false,
    };
    state.device = device;
    ui.deviceLink.href = code.url;
    ui.deviceCode.textContent = code.userCode;
    ui.devicePanel.hidden = false;
    setStatus(
      ui.deviceStatus,
      `Waiting for your approval… (code expires in ${Math.round(code.expiresIn / 60)} min)`,
    );
    await poll(device);
  } catch (error) {
    setStatus(ui.status, error.message, { error: true });
  } finally {
    ui.connect.disabled = false;
  }
}

ui.connect.addEventListener("click", () => void startDeviceFlow());

ui.deviceCancel.addEventListener("click", () => {
  if (state.device) state.device.cancelled = true;
  cancelDevice();
});

ui.disconnect.addEventListener("click", () => {
  forgetKey();
  void applyKey("");
  setStatus(ui.status, "Disconnected. No key is kept in this tab.");
});

for (const idea of examples) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = idea.split(",")[0];
  button.addEventListener("click", () => {
    ui.description.value = idea;
    ui.description.focus();
  });
  ui.examples.append(button);
}

ui.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.key) {
    setStatus(
      ui.status,
      "Connect with Pollinations first — generation spends your own Pollen.",
      {
        error: true,
      },
    );
    return;
  }
  const description = ui.description.value.trim();
  if (!description) {
    setStatus(ui.status, "Describe the game you want to play.", {
      error: true,
    });
    return;
  }
  ui.generate.disabled = true;
  ui.frameWrap.classList.add("busy");
  setStatus(ui.status, "A Pollinations text model is writing your game…");
  try {
    const game = await generateGame({ key: state.key, description });
    let coverUrl = "";
    if (ui.withArt.checked) {
      setStatus(
        ui.status,
        "Painting the cover with a Pollinations image model…",
      );
      coverUrl = URL.createObjectURL(
        await generateCover({
          key: state.key,
          description,
          seed: Math.floor(Math.random() * 1e6),
        }),
      );
    }
    showGame(game, { description, coverUrl });
    history.replaceState(
      null,
      "",
      encodeShare(description, location.href.split("#")[0]),
    );
    setStatus(ui.status, `“${game.title}” is ready. Press Restart any time.`);
  } catch (error) {
    const detail =
      error instanceof ApiError && error.status === 401
        ? "Your key was rejected. Disconnect and connect again."
        : error.message;
    setStatus(ui.status, detail, { error: true });
  } finally {
    ui.generate.disabled = false;
    ui.frameWrap.classList.remove("busy");
  }
});

ui.restart.addEventListener("click", () => {
  ui.frame.srcdoc = state.game.html;
});

ui.share.addEventListener("click", async () => {
  const url = encodeShare(state.description, location.href.split("#")[0]);
  if (!navigator.clipboard?.writeText) {
    setStatus(
      ui.status,
      "Sharing is already in the address bar — copy it there.",
      { error: true },
    );
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
    setStatus(
      ui.status,
      "Share link copied. Anyone can open it and generate the same game.",
    );
  } catch {
    setStatus(
      ui.status,
      "Could not copy. The share link is in the address bar.",
      { error: true },
    );
  }
});

const shared = decodeShare(location.hash);
if (shared) {
  ui.description.value = shared;
  setStatus(
    ui.status,
    "A shared idea is loaded. Connect and press Dream it up to play it.",
  );
}
showGame(sampleGame, { description: "", sample: true });
void applyKey(state.key);
