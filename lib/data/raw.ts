import { readFileSync } from "node:fs";
import { join } from "node:path";
import { normalize } from "./normalize";
import type { NormalizedData, RawExport } from "./types";

/**
 * Server-only loader: reads the raw export once and normalizes it.
 * Only import this from Server Components / route handlers.
 */

let cache: NormalizedData | null = null;

export function loadData(): NormalizedData {
  if (cache) return cache;
  const path = join(process.cwd(), "lib", "data", "gridpulse-data.json");
  const raw = JSON.parse(readFileSync(path, "utf8")) as RawExport;
  cache = normalize(raw);
  return cache;
}
