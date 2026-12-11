-- What a group does and where it is based (owner's call, 2026-12-11), so the
-- groups list filters like the events list: by activity and by distance.
-- Both optional: a group without them still shows, only not under such a filter.
-- The activities are the event service's ActivityType names, checked by the API.
ALTER TABLE communities ADD COLUMN activity_types text[] NOT NULL DEFAULT '{}';
ALTER TABLE communities ADD COLUMN latitude double precision;
ALTER TABLE communities ADD COLUMN longitude double precision;
ALTER TABLE communities ADD CONSTRAINT communities_place_whole
    CHECK ((latitude IS NULL) = (longitude IS NULL));
ALTER TABLE communities ADD CONSTRAINT communities_place_range
    CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180));
ALTER TABLE communities ADD CONSTRAINT communities_activities_bounded
    CHECK (cardinality(activity_types) <= 10);
