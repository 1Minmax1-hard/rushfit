CREATE TABLE rehearsal_0457 (
 slot TEXT PRIMARY KEY NOT NULL CHECK(slot IN ('sample','backup','receipt')),
 rev INTEGER NOT NULL,
 value TEXT NOT NULL,
 CHECK((slot='sample' AND ((rev IN (1,3) AND value='mock-a') OR (rev=2 AND value='mock-b')))
 OR (slot='backup' AND rev=1 AND value='mock-a')
 OR (slot='receipt' AND rev=3 AND value='verified'))
) WITHOUT ROWID;
