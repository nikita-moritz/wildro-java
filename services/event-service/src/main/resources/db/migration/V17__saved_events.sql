-- Events a signed-in person keeps for later (owner's call, 2026-12-11).
--
-- The person is an elvix id: the account lives in the user service, which this
-- database does not reach, so there is no foreign key on it. The event goes,
-- and its mark with it, when the event row is deleted.
CREATE TABLE saved_events (
    user_id   text        NOT NULL,
    event_id  bigint      NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    saved_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, event_id)
);

CREATE INDEX saved_events_event ON saved_events (event_id);
