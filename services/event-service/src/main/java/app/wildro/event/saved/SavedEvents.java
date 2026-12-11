package app.wildro.event.saved;

import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import app.wildro.event.read.EventCard;
import app.wildro.event.read.EventReader;
import app.wildro.event.read.FeedFilter;

/**
 * Who keeps which event. Only what the public may open can be saved or shows
 * in the list: published or cancelled, the same rule as the event's own page.
 * A draft or a suspended event keeps its mark but stays out of sight, and comes
 * back if it is published again.
 */
@Service
class SavedEvents {

	/** Enough for a very keen person; a bound so one account cannot fill the table. */
	static final int MAX_PER_PERSON = 500;

	private static final String VISIBLE = "e.status IN ('PUBLISHED', 'CANCELLED')";

	enum Outcome {

		SAVED, NOT_FOUND, FULL

	}

	private final JdbcClient jdbc;

	private final EventReader reader;

	SavedEvents(JdbcClient jdbc, EventReader reader) {
		this.jdbc = jdbc;
		this.reader = reader;
	}

	@Transactional(readOnly = true)
	List<EventCard> cards(String user, String locale, FeedFilter filter) {
		List<Long> ids = this.jdbc.sql("SELECT e.id FROM saved_events s JOIN events e ON e.id = s.event_id"
				+ " WHERE s.user_id = :user AND " + VISIBLE)
			.param("user", user)
			.query(Long.class)
			.list();
		return this.reader.cards(ids, locale, filter);
	}

	@Transactional(readOnly = true)
	List<String> slugs(String user) {
		return this.jdbc.sql("SELECT e.slug FROM saved_events s JOIN events e ON e.id = s.event_id"
				+ " WHERE s.user_id = :user AND " + VISIBLE + " ORDER BY e.starts_at")
			.param("user", user)
			.query(String.class)
			.list();
	}

	@Transactional
	Outcome save(String user, String slug) {
		Long id = this.jdbc.sql("SELECT e.id FROM events e WHERE e.slug = :slug AND " + VISIBLE)
			.param("slug", slug)
			.query(Long.class)
			.optional()
			.orElse(null);
		if (id == null) {
			return Outcome.NOT_FOUND;
		}
		long count = this.jdbc.sql("SELECT count(*) FROM saved_events WHERE user_id = :user")
			.param("user", user)
			.query(Long.class)
			.single();
		if (count >= MAX_PER_PERSON) {
			return Outcome.FULL;
		}
		this.jdbc.sql("INSERT INTO saved_events (user_id, event_id) VALUES (:user, :id) ON CONFLICT DO NOTHING")
			.param("user", user)
			.param("id", id)
			.update();
		return Outcome.SAVED;
	}

	@Transactional
	void forget(String user, String slug) {
		this.jdbc.sql("DELETE FROM saved_events s USING events e WHERE s.event_id = e.id"
				+ " AND s.user_id = :user AND e.slug = :slug")
			.param("user", user)
			.param("slug", slug)
			.update();
	}

}
