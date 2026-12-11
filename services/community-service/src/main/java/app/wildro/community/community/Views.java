package app.wildro.community.community;

import java.time.Instant;
import java.util.List;

/** What the API answers, in one place. */
public final class Views {

	private Views() {
	}

	/**
	 * A row of a list: the public one, or one's own, where {@code status} and the
	 * caller's {@code role} matter (null in the public list, which holds the active only).
	 */
	public record Summary(long id, String slug, String name, String area, String locale, long memberCount,
			String logoUrl, boolean test, List<String> activityTypes, String status, Role role) {
	}

	/**
	 * The public page. Only the number of members, never their names (§18.3).
	 * {@code test}: a group that only tries the site out, shown with a badge.
	 * {@code activityTypes} and the place are optional, for the list's filters.
	 */
	public record Page(long id, String slug, String name, String description, String area, String locale,
			String status, List<String> links, long memberCount, Instant createdAt, Instant closedAt, String logoUrl,
			boolean test, List<String> activityTypes, Double latitude, Double longitude) {
	}

	/** The caller's standing in one community; {@code role} null when not a member. */
	public record Standing(long id, String slug, String name, String status, Role role) {
	}

	/**
	 * A community as moderation sees it (§18.4). {@code leaders} are the owner and
	 * the admins, the only people ownership can pass to; they are filled for a
	 * superuser only, a moderator decides without names.
	 */
	public record Moderated(String slug, String name, String area, String status, String suspensionReason,
			long memberCount, Instant createdAt, String logoUrl, List<Member> leaders, List<OpenReport> reports) {
	}

	/** A report moderation has not decided on yet (DSA Art. 16). No reporter: none is stored. */
	public record OpenReport(long id, String reason, String details, Instant createdAt) {
	}

	/** A member, as other members see them. */
	public record Member(String userId, String displayName, Role role, Instant joinedAt) {
	}

}
