CREATE TABLE proposals(
 owner TEXT NOT NULL,id TEXT NOT NULL,base INTEGER NOT NULL,
 action TEXT NOT NULL,patch TEXT NOT NULL,expires INTEGER NOT NULL,
 PRIMARY KEY(owner,id)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE checkpoints(
 owner TEXT NOT NULL,version INTEGER NOT NULL,data TEXT NOT NULL,digest TEXT NOT NULL,
 saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(owner,version)
) WITHOUT ROWID;
--> statement-breakpoint
ALTER TABLE sync_batches ADD COLUMN source TEXT NOT NULL DEFAULT 'device';
--> statement-breakpoint
ALTER TABLE sync_batches ADD COLUMN ticket TEXT;
--> statement-breakpoint
CREATE UNIQUE INDEX once_per_ticket ON sync_batches(owner,ticket);
