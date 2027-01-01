DROP TRIGGER private_writes_disabled;
--> statement-breakpoint
CREATE TRIGGER first_import_only BEFORE INSERT ON revisions WHEN NEW.revision <> 1 BEGIN SELECT RAISE(ABORT,'first import only'); END;
