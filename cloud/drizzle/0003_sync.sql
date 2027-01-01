CREATE TABLE sync_batches (
 owner TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0),
 changes TEXT NOT NULL CHECK(json_valid(changes)),
 saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(owner,version)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TRIGGER sync_history_update BEFORE UPDATE ON sync_batches BEGIN SELECT RAISE(ABORT,'immutable'); END;
--> statement-breakpoint
CREATE TRIGGER sync_history_delete BEFORE DELETE ON sync_batches BEGIN SELECT RAISE(ABORT,'immutable'); END;
