package app.wildro.community.community;

import java.util.List;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * A community as its owner writes it. The database checks the same bounds once more.
 * {@code activityTypes} and the place ({@code latitude}, {@code longitude}) are
 * optional (owner's call, 2026-12-11): they let the list filter groups like events.
 */
public record CommunityRequest(@NotBlank @Size(min = 2, max = 80) String name,
		@NotBlank @Size(max = 5000) String description, @NotBlank @Size(min = 2, max = 120) String area,
		@NotNull @Pattern(regexp = "de|en|ru") String locale,
		@Size(max = 5) List<@NotBlank @Size(max = 500) @Pattern(regexp = "https://\\S+") String> links,
		@Size(max = 10) List<@NotNull @Pattern(regexp = ACTIVITY) String> activityTypes,
		@DecimalMin("-90") @DecimalMax("90") Double latitude, @DecimalMin("-180") @DecimalMax("180") Double longitude) {

	/** The event service's ActivityType names; a group does what its events do. */
	static final String ACTIVITY = "HIKING|TRAIL_RUN|CYCLING|WATER|MOUNTAINEERING|CLIMBING|FERRATA|KIDS|YOGA|CAMPING";

	/** The old shape, without activities or a place, as callers wrote it before. */
	public CommunityRequest(String name, String description, String area, String locale, List<String> links) {
		this(name, description, area, locale, links, null, null, null);
	}

	List<String> linkList() {
		return this.links == null ? List.of() : this.links.stream().map(String::strip).toList();
	}

	List<String> activityList() {
		return this.activityTypes == null ? List.of() : this.activityTypes.stream().distinct().toList();
	}

	@AssertTrue(message = "latitude and longitude go together")
	boolean isPlaceWhole() {
		return (this.latitude == null) == (this.longitude == null);
	}

}
