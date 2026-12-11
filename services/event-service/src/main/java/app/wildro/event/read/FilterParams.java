package app.wildro.event.read;

import app.wildro.event.domain.ActivityType;
import app.wildro.event.domain.Difficulty;
import app.wildro.event.domain.SearchText;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * The optional filters as they arrive in a query, bound by name: {@code type} and
 * {@code difficulty} (repeatable), {@code from} and {@code to} (days),
 * {@code minKm} and {@code maxKm}, {@code lat}, {@code lon} with {@code radiusKm}
 * for "near me", {@code price}, {@code q}, and {@code community} (repeatable).
 * One reading for every list that offers them: the feed, the archive, the saved
 * and one's own events (owner's call, 2026-12-11: the same filters on every tab).
 */
public record FilterParams(List<String> type, List<String> difficulty, String from, String to, BigDecimal minKm,
		BigDecimal maxKm, Double lat, Double lon, Integer radiusKm, String price, String q, List<Long> community) {

	/** The filter, or 400 for anything a visitor could not have picked. */
	public FeedFilter toFilter() {
		try {
			FeedFilter.Near near = null;
			if (this.lat != null || this.lon != null || this.radiusKm != null) {
				if (this.lat == null || this.lon == null || this.radiusKm == null) {
					throw new IllegalArgumentException("lat, lon and radiusKm go together");
				}
				near = new FeedFilter.Near(this.lat, this.lon, this.radiusKm);
			}
			if ((this.minKm != null && this.minKm.signum() < 0) || (this.maxKm != null && this.maxKm.signum() < 0)) {
				throw new IllegalArgumentException("distances must not be negative");
			}
			return new FeedFilter(enums(this.type, ActivityType.class), enums(this.difficulty, Difficulty.class),
					day(this.from, "from"), day(this.to, "to"), this.minKm, this.maxKm, near, cost(this.price),
					SearchText.words(this.q), this.community == null ? Set.of() : new HashSet<>(this.community));
		}
		catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage());
		}
	}

	/** {@code free} or {@code paid}; anything else is a bad request, absent means either. */
	private static FeedFilter.Cost cost(String price) {
		if (price == null || price.isBlank()) {
			return null;
		}
		return switch (price) {
			case "free" -> FeedFilter.Cost.FREE;
			case "paid" -> FeedFilter.Cost.PAID;
			default -> throw new IllegalArgumentException("price must be free or paid");
		};
	}

	private static <E extends Enum<E>> Set<E> enums(List<String> values, Class<E> type) {
		Set<E> result = EnumSet.noneOf(type);
		if (values != null) {
			for (String value : values) {
				try {
					result.add(Enum.valueOf(type, value));
				}
				catch (IllegalArgumentException ex) {
					throw new IllegalArgumentException("unknown " + type.getSimpleName() + ": " + value);
				}
			}
		}
		return result;
	}

	private static LocalDate day(String value, String name) {
		if (value == null || value.isBlank()) {
			return null;
		}
		try {
			return LocalDate.parse(value);
		}
		catch (DateTimeParseException ex) {
			throw new IllegalArgumentException(name + " must be a date like 2026-10-03");
		}
	}

}
