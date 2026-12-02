CREATE INDEX "debt_schedule_items_due_date_debt_id_idx" ON "debt_schedule_items" USING btree ("due_date", "debt_id");
