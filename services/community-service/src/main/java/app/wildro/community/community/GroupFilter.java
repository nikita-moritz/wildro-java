package app.wildro.community.community;

import java.util.List;

/**
 * The groups list's filters (owner's call, 2026-12-11), as the events list has
 * them: a text query, activities (any of them), a radius round a point, and an
 * order. {@code member} narrows to one person's groups, {@code leading} further
 * to those they lead (true) or only belong to (false); null means either.
 */
public record GroupFilter(String query, List<String> types, Near near, Sort sort, String member, Boolean leading) {

	public GroupFilter {
		query = query == null ? "" : query;
		types = types == null ? List.of() : List.copyOf(types);
		sort = sort == null ? Sort.MEMBERS : sort;
	}

	/** The largest first, the newest first, or by name. */
	public enum Sort {
		MEMBERS, NEW, NAME
	}

	/** A point the visitor's browser supplied after they asked, and a radius, never stored. */
	public record Near(double latitude, double longitude, int radiusKm) {

		public static final int MAX_RADIUS_KM = 300;

		public Near {
			if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
				throw new IllegalArgumentException("coordinates out of range");
			}
			if (radiusKm < 1 || radiusKm > MAX_RADIUS_KM) {
				throw new IllegalArgumentException("radiusKm must be between 1 and " + MAX_RADIUS_KM);
			}
		}

	}

}
