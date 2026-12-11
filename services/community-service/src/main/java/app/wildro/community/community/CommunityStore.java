package app.wildro.community.community;

import java.sql.Array;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import tools.jackson.databind.json.JsonMapper;

/** Every statement of this service. The rules live in {@link CommunityService}. */
@Repository
public class CommunityStore {

	private final JdbcClient jdbc;

	private final JsonMapper json;

	CommunityStore(JdbcClient jdbc, JsonMapper json) {
		this.jdbc = jdbc;
		this.json = json;
	}

	public record Row(long id, String slug, String name, String description, String area, String locale, String status,
			Instant createdAt, Instant closedAt, String logoFile, boolean test, List<String> activityTypes,
			Double latitude, Double longitude) {
	}

	public Optional<Row> find(String slug) {
		return this.jdbc.sql("""
				SELECT id, slug, name, description, area, locale, status, created_at, closed_at, logo_file, test,
				       activity_types, latitude, longitude
				FROM communities WHERE slug = :slug
				""").param("slug", slug).query((rs, n) -> new Row(rs.getLong("id"), rs.getString("slug"),
				rs.getString("name"), rs.getString("description"), rs.getString("area"), rs.getString("locale"),
				rs.getString("status"), rs.getTimestamp("created_at").toInstant(),
				rs.getTimestamp("closed_at") == null ? null : rs.getTimestamp("closed_at").toInstant(),
				rs.getString("logo_file"), rs.getBoolean("test"), activities(rs),
				rs.getObject("latitude", Double.class), rs.getObject("longitude", Double.class)))
			.optional();
	}

	boolean slugTaken(String slug) {
		return this.jdbc.sql("SELECT EXISTS (SELECT 1 FROM communities WHERE slug = :slug)")
			.param("slug", slug)
			.query(Boolean.class)
			.single();
	}

	long create(String slug, CommunityRequest request) {
		long id = this.jdbc.sql("""
				INSERT INTO communities (slug, name, description, area, locale, activity_types, latitude, longitude)
				VALUES (:slug, :name, :description, :area, :locale, string_to_array(:types, ','), :lat, :lon) RETURNING id
				""")
			.param("slug", slug)
			.param("name", request.name().strip())
			.param("description", request.description().strip())
			.param("area", request.area().strip())
			.param("locale", request.locale())
			.param("types", String.join(",", request.activityList()))
			.param("lat", request.latitude())
			.param("lon", request.longitude())
			.query(Long.class)
			.single();
		replaceLinks(id, request.linkList());
		return id;
	}

	void update(long id, CommunityRequest request) {
		this.jdbc.sql("""
				UPDATE communities SET name = :name, description = :description, area = :area, locale = :locale,
				    activity_types = string_to_array(:types, ','), latitude = :lat, longitude = :lon, updated_at = now()
				WHERE id = :id
				""")
			.param("id", id)
			.param("name", request.name().strip())
			.param("description", request.description().strip())
			.param("area", request.area().strip())
			.param("locale", request.locale())
			.param("types", String.join(",", request.activityList()))
			.param("lat", request.latitude())
			.param("lon", request.longitude())
			.update();
		replaceLinks(id, request.linkList());
	}

	private void replaceLinks(long id, List<String> links) {
		this.jdbc.sql("DELETE FROM community_links WHERE community_id = :id").param("id", id).update();
		for (int i = 0; i < links.size(); i++) {
			this.jdbc.sql("INSERT INTO community_links (community_id, position, url) VALUES (:id, :pos, :url)")
				.param("id", id)
				.param("pos", i)
				.param("url", links.get(i))
				.update();
		}
	}

	List<String> links(long id) {
		return this.jdbc.sql("SELECT url FROM community_links WHERE community_id = :id ORDER BY position")
			.param("id", id)
			.query(String.class)
			.list();
	}

	long memberCount(long id) {
		return this.jdbc.sql("SELECT count(*) FROM memberships WHERE community_id = :id")
			.param("id", id)
			.query(Long.class)
			.single();
	}

	/** Earth's mean radius, for the distance on the sphere (haversine) of "near me". */
	private static final double EARTH_KM = 6371.0088;

	/**
	 * Communities by the list's filters (owner's call, 2026-12-11), {@code size + 1}
	 * of them so the caller sees whether more follow. Public: the active ones.
	 * One's own ({@code filter.member()} set): every one the person is in, closed
	 * ones too, with their role, narrowed to those they lead or merely belong to.
	 * {@code query} matches name or area (a town, a region), blank matches all.
	 * A filter on activities or distance leaves out groups that name neither.
	 */
	List<Views.Summary> search(GroupFilter filter, int page, int size) {
		StringBuilder where = new StringBuilder("(lower(c.name) LIKE :pattern OR lower(c.area) LIKE :pattern)");
		Map<String, Object> params = new HashMap<>();
		params.put("pattern", containing(filter.query()));
		params.put("limit", size + 1);
		params.put("offset", page * size);
		String join = "";
		String roleColumn = "NULL";
		if (filter.member() == null) {
			where.append(" AND c.status = 'ACTIVE'");
		}
		else {
			join = " JOIN memberships me ON me.community_id = c.id AND me.user_id = :member";
			roleColumn = "me.role";
			params.put("member", filter.member());
			where.append(" AND c.status <> 'SUSPENDED'");
			if (filter.leading() != null) {
				where.append(filter.leading() ? " AND me.role IN ('OWNER', 'ADMIN')" : " AND me.role = 'MEMBER'");
			}
		}
		if (!filter.types().isEmpty()) {
			where.append(" AND c.activity_types && string_to_array(:types, ',')");
			params.put("types", String.join(",", filter.types()));
		}
		String distance = "NULL";
		if (filter.near() != null) {
			distance = "(2 * " + EARTH_KM + " * asin(sqrt(power(sin(radians(c.latitude - :lat) / 2), 2)"
					+ " + cos(radians(:lat)) * cos(radians(c.latitude)) * power(sin(radians(c.longitude - :lon) / 2), 2))))";
			where.append(" AND c.latitude IS NOT NULL AND ").append(distance).append(" <= :radius");
			params.put("lat", filter.near().latitude());
			params.put("lon", filter.near().longitude());
			params.put("radius", (double) filter.near().radiusKm());
		}
		String order = switch (filter.sort()) {
			case NEW -> "c.created_at DESC, c.id DESC";
			case NAME -> "lower(c.name), c.id";
			case MEMBERS -> "count(m.user_id) DESC, c.id";
		};
		String sql = "SELECT c.id, c.slug, c.name, c.area, c.locale, c.logo_file, c.test, c.activity_types, c.status, "
				+ roleColumn + " AS role, count(m.user_id) AS members"
				+ " FROM communities c LEFT JOIN memberships m ON m.community_id = c.id" + join
				+ " WHERE " + where + " GROUP BY c.id" + (filter.member() == null ? "" : ", me.role")
				+ " ORDER BY " + order + " LIMIT :limit OFFSET :offset";
		return this.jdbc.sql(sql)
			.params(params)
			// logoUrl carries the file name here; the service turns it into the address.
			.query((rs, n) -> new Views.Summary(rs.getLong("id"), rs.getString("slug"), rs.getString("name"),
					rs.getString("area"), rs.getString("locale"), rs.getLong("members"), rs.getString("logo_file"),
					rs.getBoolean("test"), activities(rs), filter.member() == null ? null : rs.getString("status"),
					rs.getString("role") == null ? null : Role.valueOf(rs.getString("role"))))
			.list();
	}

	private static List<String> activities(ResultSet rs) throws SQLException {
		Array array = rs.getArray("activity_types");
		return array == null ? List.of() : List.of((String[]) array.getArray());
	}

	Optional<Role> roleOf(long community, String userId) {
		return this.jdbc.sql("SELECT role FROM memberships WHERE community_id = :c AND user_id = :u")
			.param("c", community)
			.param("u", userId)
			.query((rs, n) -> Role.valueOf(rs.getString("role")))
			.optional();
	}

	List<Views.Member> members(long community) {
		return this.jdbc.sql("""
				SELECT user_id, display_name, role, joined_at FROM memberships WHERE community_id = :c
				ORDER BY CASE role WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END, joined_at
				""")
			.param("c", community)
			.query((rs, n) -> new Views.Member(rs.getString("user_id"), rs.getString("display_name"),
					Role.valueOf(rs.getString("role")), rs.getTimestamp("joined_at").toInstant()))
			.list();
	}

	List<Views.Standing> standingsOf(String userId) {
		return this.jdbc.sql("""
				SELECT c.id, c.slug, c.name, c.status, m.role FROM memberships m JOIN communities c ON c.id = m.community_id
				WHERE m.user_id = :u ORDER BY CASE m.role WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END, c.name
				""")
			.param("u", userId)
			.query((rs, n) -> new Views.Standing(rs.getLong("id"), rs.getString("slug"), rs.getString("name"),
					rs.getString("status"), Role.valueOf(rs.getString("role"))))
			.list();
	}

	long ownedActive(String userId) {
		return this.jdbc.sql("""
				SELECT count(*) FROM memberships m JOIN communities c ON c.id = m.community_id
				WHERE m.user_id = :u AND m.role = 'OWNER' AND c.status <> 'CLOSED'
				""").param("u", userId).query(Long.class).single();
	}

	void join(long community, String userId, String displayName, Role role, Instant at) {
		this.jdbc.sql("""
				INSERT INTO memberships (community_id, user_id, role, display_name, joined_at, role_since)
				VALUES (:c, :u, :role, :name, :at, :at)
				""")
			.param("c", community)
			.param("u", userId)
			.param("role", role.name())
			.param("name", displayName)
			.param("at", Timestamp.from(at))
			.update();
	}

	/** The name members see follows the person's current one each time they act here. */
	void refreshName(long community, String userId, String displayName) {
		this.jdbc.sql("UPDATE memberships SET display_name = :n WHERE community_id = :c AND user_id = :u AND display_name <> :n")
			.param("n", displayName)
			.param("c", community)
			.param("u", userId)
			.update();
	}

	void leave(long community, String userId) {
		this.jdbc.sql("DELETE FROM memberships WHERE community_id = :c AND user_id = :u")
			.param("c", community)
			.param("u", userId)
			.update();
	}

	void setRole(long community, String userId, Role role, Instant at) {
		this.jdbc.sql("UPDATE memberships SET role = :role, role_since = :at WHERE community_id = :c AND user_id = :u")
			.param("role", role.name())
			.param("at", Timestamp.from(at))
			.param("c", community)
			.param("u", userId)
			.update();
	}

	void setLogo(long community, String file) {
		this.jdbc.sql("UPDATE communities SET logo_file = :f, updated_at = now() WHERE id = :id")
			.param("f", file)
			.param("id", community)
			.update();
	}

	void report(long community, String reason, String details) {
		this.jdbc.sql("INSERT INTO community_reports (community_id, reason, details) VALUES (:c, :r, :d)")
			.param("c", community)
			.param("r", reason)
			.param("d", details)
			.update();
	}

	/** Open reports of the given communities, oldest first, by address. */
	Map<String, List<Views.OpenReport>> openReports(List<String> slugs) {
		if (slugs.isEmpty()) {
			return Map.of();
		}
		Map<String, List<Views.OpenReport>> bySlug = new java.util.HashMap<>();
		this.jdbc.sql("""
				SELECT c.slug, r.id, r.reason, r.details, r.created_at
				FROM community_reports r JOIN communities c ON c.id = r.community_id
				WHERE r.status = 'OPEN' AND c.slug IN (:slugs)
				ORDER BY r.created_at, r.id
				""")
			.param("slugs", slugs)
			.query((rs, n) -> {
				bySlug.computeIfAbsent(rs.getString("slug"), (key) -> new java.util.ArrayList<>())
					.add(new Views.OpenReport(rs.getLong("id"), rs.getString("reason"), rs.getString("details"),
							rs.getTimestamp("created_at").toInstant()));
				return null;
			})
			.list();
		return bySlug;
	}

	/** Closes every open report of the community as acted upon. */
	void closeReports(long community, String moderator, Instant at) {
		this.jdbc.sql("""
				UPDATE community_reports SET status = 'ACTIONED', resolved_at = :at, resolved_by = :by
				WHERE community_id = :c AND status = 'OPEN'
				""").param("at", Timestamp.from(at)).param("by", moderator).param("c", community).update();
	}

	/** @return the community of the report, when it was open and is now dismissed */
	Optional<Long> dismissReport(long report, String moderator, Instant at) {
		return this.jdbc.sql("""
				UPDATE community_reports SET status = 'DISMISSED', resolved_at = :at, resolved_by = :by
				WHERE id = :id AND status = 'OPEN' RETURNING community_id
				""").param("at", Timestamp.from(at)).param("by", moderator).param("id", report).query(Long.class).optional();
	}

	/**
	 * Communities moderation can act on: active and suspended. Those with open
	 * reports come first, then the suspended, then the newest. {@code query}
	 * matches name or address, blank matches all.
	 */
	List<Views.Moderated> moderated(String query, int limit) {
		String pattern = containing(query);
		return this.jdbc.sql("""
				SELECT c.slug, c.name, c.area, c.status, c.suspension_reason, c.created_at, c.logo_file, count(m.user_id) AS members
				FROM communities c LEFT JOIN memberships m ON m.community_id = c.id
				WHERE c.status IN ('ACTIVE', 'SUSPENDED')
				  AND (lower(c.name) LIKE :pattern OR c.slug LIKE :pattern)
				GROUP BY c.id
				ORDER BY EXISTS (SELECT 1 FROM community_reports r WHERE r.community_id = c.id AND r.status = 'OPEN') DESC,
				         CASE c.status WHEN 'SUSPENDED' THEN 0 ELSE 1 END, c.created_at DESC, c.id DESC
				LIMIT :limit
				""")
			.param("pattern", pattern)
			.param("limit", limit)
			.query((rs, n) -> new Views.Moderated(rs.getString("slug"), rs.getString("name"), rs.getString("area"),
					rs.getString("status"), rs.getString("suspension_reason"), rs.getLong("members"),
					rs.getTimestamp("created_at").toInstant(), rs.getString("logo_file"), List.of(), List.of()))
			.list();
	}

	/** The owner and the admins, owner first. */
	List<Views.Member> leaders(String slug) {
		return this.jdbc.sql("""
				SELECT m.user_id, m.display_name, m.role, m.joined_at
				FROM memberships m JOIN communities c ON c.id = m.community_id
				WHERE c.slug = :slug AND m.role IN ('OWNER', 'ADMIN')
				ORDER BY CASE m.role WHEN 'OWNER' THEN 0 ELSE 1 END, m.role_since, m.joined_at
				""")
			.param("slug", slug)
			.query((rs, n) -> new Views.Member(rs.getString("user_id"), rs.getString("display_name"),
					Role.valueOf(rs.getString("role")), rs.getTimestamp("joined_at").toInstant()))
			.list();
	}

	/** The admin who has held the role longest, the heir when the owner's account is deleted (§18.1). */
	Optional<String> longestAdmin(long community) {
		return this.jdbc.sql("""
				SELECT user_id FROM memberships WHERE community_id = :c AND role = 'ADMIN'
				ORDER BY role_since, joined_at LIMIT 1
				""").param("c", community).query(String.class).optional();
	}

	void setStatus(long community, String status, String reason, Instant closedAt) {
		this.jdbc.sql("""
				UPDATE communities SET status = :status, suspension_reason = :reason, closed_at = :closed,
				    updated_at = now()
				WHERE id = :id
				""")
			.param("status", status)
			.param("reason", reason)
			.param("closed", closedAt == null ? null : Timestamp.from(closedAt))
			.param("id", community)
			.update();
	}

	void audit(String actor, String action, long community, Map<String, ?> details) {
		this.jdbc.sql("""
				INSERT INTO audit_log (actor, action, community_id, details) VALUES (:actor, :action, :c, CAST(:d AS jsonb))
				""")
			.param("actor", actor)
			.param("action", action)
			.param("c", community)
			.param("d", details == null || details.isEmpty() ? null : this.json.writeValueAsString(details))
			.update();
	}

	void outbox(String type, long community, Map<String, ?> payload) {
		this.jdbc.sql("INSERT INTO outbox (type, community_id, payload) VALUES (:t, :c, CAST(:p AS jsonb))")
			.param("t", type)
			.param("c", community)
			.param("p", this.json.writeValueAsString(payload))
			.update();
	}

	public List<String> communitiesOf(String userId) {
		return this.jdbc.sql("SELECT c.slug FROM memberships m JOIN communities c ON c.id = m.community_id WHERE m.user_id = :u")
			.param("u", userId)
			.query(String.class)
			.list();
	}

	/** A LIKE pattern for "contains", lower case, with the user's own wildcards taken literally. */
	private static String containing(String query) {
		String text = query == null ? "" : query.strip().toLowerCase();
		return "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
	}

}
