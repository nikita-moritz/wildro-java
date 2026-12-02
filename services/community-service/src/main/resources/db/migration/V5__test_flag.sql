-- A group that only tries the site out (owner's call, 2026-12-02): shown with a
-- "Test" badge so nobody takes it for a real one. Set by the operator in the
-- database, never through the API, so no visitor can mark or unmark a group.
ALTER TABLE communities ADD COLUMN test boolean NOT NULL DEFAULT false;
