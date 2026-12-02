-- An event that only tries the site out (owner's call, 2026-12-02): shown with
-- a "Test" badge so nobody goes to it. Set by the operator in the database,
-- never through the API or the import, so no visitor can mark or unmark one.
ALTER TABLE events ADD COLUMN test boolean NOT NULL DEFAULT false;
