const MAX_SESSION_MS = 12 * 60 * 60 * 1000;

export const sessionDeadline = (startedAt: Date, existingDeadline?: Date) =>
  new Date(Math.min(startedAt.getTime() + MAX_SESSION_MS, existingDeadline?.getTime() ?? Infinity));
