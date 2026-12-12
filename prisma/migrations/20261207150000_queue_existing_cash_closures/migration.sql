-- Reponer el cierre de turnos cuya apertura ya forma parte de la sincronización.
INSERT INTO "SyncOutboxEvent" ("id", "type", "aggregateId", "payload")
SELECT gen_random_uuid(), 'local_close_cash', closing."id",
       jsonb_build_object(
         'cashSessionId', closing."id",
         'companyId', closing."companyId",
         'closedAt', to_char(closing."closedAt", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
       )
FROM "CashSession" closing
JOIN "SyncOutboxEvent" opening
  ON opening."aggregateId" = closing."id" AND opening."type" = 'local_open_cash'
WHERE closing."status" = 'CLOSED' AND closing."closedAt" IS NOT NULL
ON CONFLICT ("type", "aggregateId") DO NOTHING;
