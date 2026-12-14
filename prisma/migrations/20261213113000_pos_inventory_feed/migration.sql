CREATE TABLE "PosInventoryChange" (
  "sequence" BIGSERIAL PRIMARY KEY,
  "companyId" UUID NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
  "payload" JSONB NOT NULL
);
CREATE INDEX "PosInventoryChange_companyId_sequence_idx" ON "PosInventoryChange" ("companyId", "sequence");

CREATE FUNCTION pos_inventory_payload(m "InventoryMovement", w "Warehouse") RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'id', m."id", 'productId', m."productId", 'type', m."type",
    'quantity', m."quantity"::text, 'quantityIn', m."quantityIn"::text,
    'quantityOut', m."quantityOut"::text, 'createdAt', to_char(m."createdAt", 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'documentRef', m."documentRef", 'reason', m."reason", 'reference', m."reference",
    'createdById', m."createdById", 'warehouse', jsonb_build_object(
      'id', w."id", 'name', w."name", 'code', w."code", 'type', w."type"
    )
  );
$$;

CREATE FUNCTION record_pos_inventory_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  warehouse "Warehouse";
BEGIN
  SELECT * INTO STRICT warehouse FROM "Warehouse" WHERE "id" = NEW."warehouseId";
  PERFORM pg_advisory_xact_lock(hashtextextended('pos-inventory:' || warehouse."companyId"::text, 0));
  INSERT INTO "PosInventoryChange" ("companyId", "payload")
    VALUES (warehouse."companyId", pos_inventory_payload(NEW, warehouse));
  RETURN NEW;
END;
$$;

CREATE TRIGGER pos_inventory_change AFTER INSERT ON "InventoryMovement"
FOR EACH ROW EXECUTE FUNCTION record_pos_inventory_change();

INSERT INTO "PosInventoryChange" ("companyId", "payload")
SELECT w."companyId", pos_inventory_payload(m, w)
FROM "InventoryMovement" m JOIN "Warehouse" w ON w."id" = m."warehouseId"
ORDER BY m."createdAt", m."id";
