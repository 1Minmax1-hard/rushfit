CREATE TABLE private_store (
 id INTEGER PRIMARY KEY CHECK(id=1),
 schema_tag TEXT NOT NULL CHECK(schema_tag='rushfit.private.v1')
);
--> statement-breakpoint
CREATE TABLE revisions (
 owner TEXT NOT NULL CHECK(length(owner)>0),
 kind TEXT NOT NULL CHECK(kind IN ('settings','profile','schedule','foods','logs','activityDays','cardio','trainingFeedback','wellness','weights','water','dailySnapshots','nutritionLedger','bal','plans')),
 record_key TEXT NOT NULL CHECK(length(record_key) BETWEEN 1 AND 256),
 revision INTEGER NOT NULL CHECK(revision>=1),
 body TEXT NOT NULL CHECK(json_valid(body)),
 saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(owner,kind,record_key,revision)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TRIGGER keep_history BEFORE UPDATE ON revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
--> statement-breakpoint
CREATE TRIGGER keep_deleted_history BEFORE DELETE ON revisions BEGIN SELECT RAISE(ABORT,'immutable'); END;
--> statement-breakpoint
CREATE TRIGGER private_writes_disabled BEFORE INSERT ON revisions BEGIN SELECT RAISE(ABORT,'business writes disabled'); END;
