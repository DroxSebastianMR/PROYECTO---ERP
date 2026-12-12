import { ApiErrorCode as Code } from "../../shared/errors/index.js";
import type { SyncErrorCode } from "./sync.errors.js";

const MAX_BACKOFF_MS = 15 * 60_000;

const configurationOrInvalidData = new Set<SyncErrorCode>([
  Code.SYNC_INVALID_CREDENTIALS,
  Code.SYNC_COMPANY_NOT_ALLOWED,
  Code.SYNC_INVALID_PACKET,
  Code.SYNC_INVALID_EVENT,
  Code.SYNC_INVALID_CLOSURE,
  Code.SYNC_EVENT_CONFLICT,
  Code.SYNC_PAYLOAD_TOO_LARGE,
]);

export const syncRetryDelayMs = (attempt: number, intervalMs: number, failure: SyncErrorCode) => {
  if (configurationOrInvalidData.has(failure)) return MAX_BACKOFF_MS;

  // Half a cycle leaves room for the next poll on the first failure.
  const baseDelay = Math.min(intervalMs / 2, 30_000);
  return Math.min(MAX_BACKOFF_MS, baseDelay * 2 ** Math.min(Math.max(attempt - 1, 0), 16));
};
