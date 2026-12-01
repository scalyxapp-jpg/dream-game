/** Bring Your Own Pollen: device flow, no app key and no secret in this repo. */

const ENTER = "https://enter.pollinations.ai";
const STORAGE_KEY = "dream-game:key";
const SCOPE = "generate keys usage";

/** The visitor's scoped key lives in this tab only. */
export function readKey() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function saveKey(key) {
  try {
    sessionStorage.setItem(STORAGE_KEY, key);
  } catch {
    // Private browsing can block storage; the key still works for this session.
  }
}

export function forgetKey() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
}

async function post(path, fields) {
  const response = await fetch(`${ENTER}${path}`, {
    method: "POST",
    body: new URLSearchParams(fields),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok && !body.error) {
    throw new Error(
      body.error_description || `Request failed (${response.status})`,
    );
  }
  return body;
}

/** Ask Enter for a short user code the visitor approves in their browser. */
export async function requestDeviceCode() {
  const data = await post("/api/device/code", { scope: SCOPE });
  if (!data.device_code || !data.user_code || !data.verification_uri_complete) {
    throw new Error("Pollinations did not return a device code.");
  }
  return {
    deviceCode: data.device_code,
    userCode: data.user_code,
    url: data.verification_uri_complete,
    interval: Number(data.interval) || 5,
    expiresIn: Number(data.expires_in) || 1800,
  };
}

/**
 * One poll of the device token endpoint.
 * Returns `{ key }` on approval, or `{ error }` while pending / denied / expired.
 */
export async function pollDeviceCode(deviceCode) {
  const data = await post("/api/device/token", {
    device_code: deviceCode,
    grant_type: "urn:ietf:params:oauth:grant-type:device_code",
  });
  if (data.access_token) return { key: data.access_token };
  return {
    error: data.error || "request_failed",
    description: data.error_description || "",
  };
}

/** Best-effort balance line; a failed call must not block the game. */
export async function fetchBalance(key) {
  const response = await fetch("https://gen.pollinations.ai/account/balance", {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!response.ok) throw new Error("Balance unavailable");
  const data = await response.json();
  return Number(data.balance);
}
