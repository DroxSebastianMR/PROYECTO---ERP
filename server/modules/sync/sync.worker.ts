import { applyInventoryChanges } from "./pos-inventory.js";
import { applyCatalogChanges } from "./pos-catalog.js";
import { applyUserDirectory } from "./user-directory.js";
import { z } from "zod";
import { customerCreationPayload, customerCursor, importCustomer } from "./customer-creation.js";
import { ApiErrorCode as Code, HttpStatusCode as Status } from "../../shared/errors/index.js";
import { isSyncErrorCode, SyncError, type SyncErrorCode } from "./sync.errors.js";
import { syncRetryDelayMs } from "./sync-retry-policy.js";
import { prisma } from "../../lib/prisma.js";

const DEFAULT_INTERVAL_SECONDS = 60;
const MAX_EVENTS = 100;
const MAX_PACKET_BYTES = 950_000;
const REQUEST_TIMEOUT_MS = 20_000;
const LEASE_MS = 90_000;

function readTarget() {
  const url = process.env.CLOUD_SYNC_URL?.trim();
  const key = process.env.CLOUD_SYNC_API_KEY?.trim();
  if (!url && !key) return undefined;
  if (!url || !key || key.length < 32) throw new SyncError(Code.SYNC_CONFIGURATION_INVALID);

  const target = URL.canParse(url) ? new URL(url) : null;
  if (!target) throw new SyncError(Code.SYNC_CONFIGURATION_INVALID);
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(target.hostname);
  if (
    target.username ||
    target.password ||
    (target.protocol !== "https:" && !(loopback && target.protocol === "http:"))
  ) {
    throw new SyncError(Code.SYNC_CONFIGURATION_INVALID);
  }
  const seconds = Number(
    process.env.CLOUD_SYNC_INTERVAL_SECONDS?.trim() || DEFAULT_INTERVAL_SECONDS,
  );
  if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > 86_400) {
    throw new SyncError(Code.SYNC_CONFIGURATION_INVALID);
  }
  return { url: target, key, intervalMs: seconds * 1000 };
}

type Target = NonNullable<ReturnType<typeof readTarget>>;
let timer: ReturnType<typeof setInterval> | undefined;
let running = false;

export function startSyncWorker() {
  if (timer) return;
  const target = readTarget();
  if (!target) return;

  const run = () => {
    if (running) return;
    running = true;
    void syncPendingEvents(target)
      .catch((error: unknown) => {
        const failure =
          error instanceof SyncError ? error : new SyncError(Code.SYNC_PROCESSING_FAILED);
        console.error({ code: failure.code, message: failure.message });
      })
      .finally(() => {
        running = false;
      });
  };
  timer = setInterval(run, target.intervalMs).unref();
  run();
}

async function syncPendingEvents(target: Target) {
  const now = new Date();
  const pending = { deliveredAt: null, nextAttemptAt: { lte: now } };
  const candidates = await prisma.syncOutboxEvent.findMany({
    where: pending,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: MAX_EVENTS,
  });

  const legacyOpeningIds = candidates
    .filter(
      ({ type, payload }) =>
        type === "local_open_cash" &&
        payload &&
        typeof payload === "object" &&
        !Array.isArray(payload) &&
        !payload.openedByName,
    )
    .map(({ aggregateId }) => aggregateId);
  const sessions = legacyOpeningIds.length
    ? await prisma.cashSession.findMany({
        where: { id: { in: legacyOpeningIds } },
        select: { id: true, openedBy: { select: { fullName: true } } },
      })
    : [];
  const openingNames = new Map(sessions.map(({ id, openedBy }) => [id, openedBy.fullName]));

  const source = target.url.toString();
  const cursor = (await prisma.customerSyncCursor.findUnique({ where: { source } }))?.cursor ?? 0n;
  const catalogSource = source + "#pos-catalog";
  const catalogCursor =
    (await prisma.customerSyncCursor.findUnique({ where: { source: catalogSource } }))?.cursor ??
    0n;
  const inventorySource = source + "#pos-inventory";
  const inventoryCursor =
    (await prisma.customerSyncCursor.findUnique({ where: { source: inventorySource } }))?.cursor ??
    0n;
  const events = [];
  let bytes = Buffer.byteLength('{"version":1,"events":[],"customerCursor":"0000000000000000000"}');
  for (const candidate of candidates) {
    const openedByName =
      candidate.type === "local_open_cash" && openingNames.get(candidate.aggregateId);
    const payload = candidate.payload;
    const event = {
      id: candidate.id,
      type: candidate.type,
      version: 1,
      payload:
        openedByName && payload && typeof payload === "object" && !Array.isArray(payload)
          ? { ...payload, openedByName }
          : payload,
    };
    const eventBytes = Buffer.byteLength(JSON.stringify(event)) + 1;
    if (eventBytes >= MAX_PACKET_BYTES - 64) {
      await prisma.syncOutboxEvent.updateMany({
        where: { id: event.id, ...pending },
        data: {
          lastError: describeFailure(Code.SYNC_PAYLOAD_TOO_LARGE),
          nextAttemptAt: new Date(now.getTime() + 3_600_000),
        },
      });
      continue;
    }
    if (bytes + eventBytes > MAX_PACKET_BYTES) break;
    events.push(event);
    bytes += eventBytes;
  }

  const leaseUntil = new Date(now.getTime() + LEASE_MS);
  const claimed = events.length
    ? await prisma.syncOutboxEvent.updateManyAndReturn({
        where: { ...pending, id: { in: events.map(({ id }) => id) } },
        data: { nextAttemptAt: leaseUntil, attempts: { increment: 1 } },
        select: { id: true, attempts: true },
      })
    : [];
  const claimedAttempts = new Map(claimed.map(({ id, attempts }) => [id, attempts]));
  const packet = events.filter(({ id }) => claimedAttempts.has(id));
  let customerChanges: unknown;
  let userDirectory: unknown;
  let catalog: unknown;
  let inventory: unknown;

  const results = new Map<string, { status: number; code?: unknown }>();
  let packetError: SyncErrorCode = Code.SYNC_INVALID_ACKNOWLEDGEMENT;
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(target.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${target.key}`,
        "X-Clienty-User-Directory": "2",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        version: 1,
        events: packet,
        customerCursor: cursor.toString(),
        catalogCursor: catalogCursor.toString(),
        inventoryCursor: inventoryCursor.toString(),
        includeUserDirectory: true,
      }),
      signal,
      redirect: "error",
    });
    const body: unknown = await response.json().catch(() => null);
    signal.throwIfAborted();
    if (
      response.ok &&
      body &&
      typeof body === "object" &&
      "results" in body &&
      Array.isArray(body.results)
    ) {
      customerChanges = "customerChanges" in body ? body.customerChanges : undefined;
      userDirectory = "userDirectory" in body ? body.userDirectory : undefined;
      catalog = "catalog" in body ? body.catalog : undefined;
      inventory = "inventory" in body ? body.inventory : undefined;
      for (const result of body.results) {
        if (result && claimedAttempts.has(result.id) && Number.isInteger(result.status)) {
          results.set(result.id, results.has(result.id) ? { status: 0 } : result);
        }
      }
    } else if (!response.ok) {
      const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
      packetError = isSyncErrorCode(code) ? code : remoteFailure(response.status);
    }
  } catch {
    packetError = signal.aborted ? Code.SYNC_REQUEST_TIMEOUT : Code.SYNC_CLOUD_UNAVAILABLE;
  }

  const sentAt = new Date();
  if (packet.length)
    await prisma.$transaction(
      packet.map(({ id }) => {
        const result = results.get(id);
        const delivered = result?.status === Status.OK || result?.status === Status.CREATED;
        const failure = !result?.status
          ? packetError
          : isSyncErrorCode(result.code)
            ? result.code
            : remoteFailure(result.status);
        return prisma.syncOutboxEvent.updateMany({
          where: { id, deliveredAt: null, nextAttemptAt: leaseUntil },
          data: delivered
            ? { deliveredAt: sentAt, lastError: null }
            : {
                lastError: describeFailure(failure),
                nextAttemptAt: new Date(
                  sentAt.getTime() +
                    syncRetryDelayMs(claimedAttempts.get(id) ?? 1, target.intervalMs, failure),
                ),
              },
        });
      }),
    );
  const downloads = [
    {
      feed: "customers",
      run: async () => {
        if (customerChanges !== undefined)
          await applyCustomerChanges(source, cursor, customerChanges);
        else if (!packet.length) throw new SyncError(packetError);
      },
    },
    {
      feed: "users",
      run: async () => {
        if (userDirectory !== undefined) await applyUserDirectory(userDirectory);
      },
    },
    {
      feed: "catalog-inventory",
      run: async () => {
        if (catalog !== undefined) await applyCatalogChanges(catalogSource, catalogCursor, catalog);
        if (inventory !== undefined)
          await applyInventoryChanges(inventorySource, inventoryCursor, inventory);
      },
    },
  ];
  const applied = await Promise.allSettled(downloads.map(({ run }) => run()));
  applied.forEach((result, index) => {
    if (result.status === "fulfilled") return;
    const error =
      result.reason instanceof SyncError
        ? result.reason
        : new SyncError(Code.SYNC_PROCESSING_FAILED);
    console.error({ feed: downloads[index].feed, code: error.code, message: error.message });
  });
}

const customerFeed = z
  .array(z.strictObject({ sequence: customerCursor, payload: customerCreationPayload }))
  .max(100);

async function applyCustomerChanges(source: string, cursor: bigint, raw: unknown) {
  const feed = customerFeed.safeParse(raw);
  if (!feed.success) throw new SyncError(Code.SYNC_INVALID_ACKNOWLEDGEMENT);
  let next = cursor;
  for (const change of feed.data) {
    const sequence = BigInt(change.sequence);
    if (sequence <= next) throw new SyncError(Code.SYNC_INVALID_ACKNOWLEDGEMENT);
    next = sequence;
  }
  if (next === cursor) return;

  await prisma.$transaction(async (tx) => {
    await tx.customerSyncCursor.upsert({ where: { source }, create: { source }, update: {} });
    for (const { payload } of feed.data) await importCustomer(tx, payload);
    await tx.customerSyncCursor.updateMany({
      where: { source, cursor: { lt: next } },
      data: { cursor: next },
    });
  });
}

const describeFailure = (code: SyncErrorCode) => {
  const error = new SyncError(code);
  return `[${error.code}] ${error.message}`;
};

const remoteFailure = (status: number): SyncErrorCode => {
  switch (status) {
    case Status.UNAUTHORIZED:
      return Code.SYNC_INVALID_CREDENTIALS;
    case Status.FORBIDDEN:
      return Code.SYNC_COMPANY_NOT_ALLOWED;
    case Status.PAYLOAD_TOO_LARGE:
      return Code.SYNC_PAYLOAD_TOO_LARGE;
    case Status.SERVICE_UNAVAILABLE:
      return Code.SYNC_CLOUD_UNAVAILABLE;
    case Status.GATEWAY_TIMEOUT:
      return Code.SYNC_REQUEST_TIMEOUT;
    default:
      return Code.SYNC_REMOTE_REJECTED;
  }
};
