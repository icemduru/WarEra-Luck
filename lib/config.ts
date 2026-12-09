import { readFileSync } from "node:fs";
import { join } from "node:path";

const ENV_VAR = "WARERA_DEFAULT_API_KEY";
const KEY_PATTERN = /^wae_[a-f0-9]{32,}$/i;

let cached: { key: string | null } | null = null;

function loadFromFile(): string | null {
  const path = join(process.cwd(), "X-API-Key.txt");
  try {
    const value = readFileSync(path, "utf8").trim();
    if (KEY_PATTERN.test(value)) return value;
  } catch {
    // optional local file not present
  }
  return null;
}

function resolve(): string | null {
  if (cached) return cached.key;

  const fromEnv = process.env[ENV_VAR]?.trim();
  const key = fromEnv && KEY_PATTERN.test(fromEnv) ? fromEnv : loadFromFile();

  cached = { key };
  return key;
}

export function defaultApiKey(): string | null {
  return resolve();
}

export function hasDefaultKey(): boolean {
  return resolve() !== null;
}

export function chooseApiKey(supplied: string | undefined): string | null {
  const trimmed = supplied?.trim();
  if (trimmed && KEY_PATTERN.test(trimmed)) return trimmed;
  return resolve();
}
