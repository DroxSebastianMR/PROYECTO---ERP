CREATE TABLE "PosCatalogChange" (
  "sequence" BIGSERIAL PRIMARY KEY,
  "companyId" UUID NOT NULL REFERENCES "Company"("id") ON DELETE CASCADE,
  "payload" JSONB NOT NULL
);
CREATE INDEX "PosCatalogChange_companyId_sequence_idx" ON "PosCatalogChange" ("companyId", "sequence");

CREATE FUNCTION pos_catalog_payload(product "Product", active boolean) RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_build_object('id', product."id", 'sku', product."sku", 'name', product."name",
    'barcode', product."barcode", 'unit', product."unit", 'presentation', product."presentation",
    'salePrice', product."salePrice"::text, 'taxTreatment', product."taxTreatment",
    'imageUrl', product."imageUrl", 'description', product."description", 'isActive', active);
$$;

CREATE FUNCTION record_pos_catalog_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  product "Product";
BEGIN
  IF TG_OP = 'DELETE' THEN product := OLD; ELSE product := NEW; END IF;
  IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM "Company" WHERE "id" = product."companyId") THEN
    RETURN OLD;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('pos-catalog:' || product."companyId"::text, 0));
  INSERT INTO "PosCatalogChange" ("companyId", "payload") VALUES (
    product."companyId", pos_catalog_payload(product, TG_OP <> 'DELETE' AND product."isActive")
  );
  RETURN product;
END;
$$;
CREATE TRIGGER pos_catalog_change AFTER INSERT OR UPDATE OR DELETE ON "Product"
FOR EACH ROW EXECUTE FUNCTION record_pos_catalog_change();
INSERT INTO "PosCatalogChange" ("companyId", "payload")
SELECT "companyId", pos_catalog_payload(p, "isActive") FROM "Product" p ORDER BY "id";
