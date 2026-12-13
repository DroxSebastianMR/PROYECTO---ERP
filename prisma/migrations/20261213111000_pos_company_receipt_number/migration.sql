CREATE INDEX "SaleDocument_type_series_number_idx" ON "SaleDocument" ("type", "series", "number");
DROP INDEX "SaleDocument_type_series_number_key";
