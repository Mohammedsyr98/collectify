CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");
--> statement-breakpoint
CREATE INDEX "verification_value_idx" ON "verification" USING btree ("value");
--> statement-breakpoint
CREATE FUNCTION "verification_replace_password_reset_tokens"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF NEW."identifier" LIKE 'reset-password:%' THEN
		PERFORM pg_advisory_xact_lock(hashtextextended(NEW."value", 0));
		DELETE FROM "verification"
		WHERE "value" = NEW."value"
		  AND "identifier" LIKE 'reset-password:%';
	END IF;

	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "verification_replace_password_reset_tokens"
BEFORE INSERT ON "verification"
FOR EACH ROW
EXECUTE FUNCTION "verification_replace_password_reset_tokens"();
--> statement-breakpoint
CREATE FUNCTION "account_clear_password_reset_tokens"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	IF NEW."provider_id" = 'credential'
	  AND NEW."password" IS NOT NULL
	  AND NEW."password" IS DISTINCT FROM OLD."password" THEN
		PERFORM pg_advisory_xact_lock(hashtextextended(NEW."user_id", 0));
		DELETE FROM "verification"
		WHERE "value" = NEW."user_id"
		  AND "identifier" LIKE 'reset-password:%';
	END IF;

	RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "account_clear_password_reset_tokens"
BEFORE UPDATE OF "password" ON "account"
FOR EACH ROW
EXECUTE FUNCTION "account_clear_password_reset_tokens"();
