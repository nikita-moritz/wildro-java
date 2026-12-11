package app.wildro.community.community;

import java.net.URI;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * {@code /v1/communities}: the list and the page are public (they are search
 * traffic, §18.3); everything else needs the person's elvix JWT and is decided
 * by {@link CommunityService}. Refusals are problem details with a {@code code}
 * ({@link Refusals}).
 */
@RestController
class CommunityController {

	static final int PAGE_SIZE = 24;

	static final int MAX_QUERY_LENGTH = 100;

	private final CommunityService service;

	CommunityController(CommunityService service) {
		this.service = service;
	}

	/**
	 * Active communities, by the list's filters (owner's call, 2026-12-11):
	 * {@code q} by name or town, {@code type} (repeatable, any of them),
	 * {@code lat}, {@code lon} with {@code radiusKm} for "near me", and
	 * {@code sort}: {@code members} (the default), {@code new} or {@code name}.
	 */
	@GetMapping("/v1/communities")
	Map<String, Object> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "") String q,
			@RequestParam(name = "type", required = false) List<String> types, @RequestParam(required = false) Double lat,
			@RequestParam(required = false) Double lon, @RequestParam(required = false) Integer radiusKm,
			@RequestParam(required = false) String sort) {
		int safe = Math.max(0, Math.min(page, 50));
		GroupFilter filter = filter(q, types, lat, lon, radiusKm, sort, null, null);
		List<Views.Summary> rows = this.service.list(filter, safe, PAGE_SIZE);
		return Map.of("items", rows.stream().limit(PAGE_SIZE).toList(), "page", safe, "hasNext", rows.size() > PAGE_SIZE);
	}

	/**
	 * The caller's own communities as list rows, closed ones too, with their
	 * role: the same filters as the public list, and {@code role}, {@code lead}
	 * for those they run or {@code member} for those they only belong to.
	 */
	@GetMapping("/v1/me/communities/list")
	List<Views.Summary> mineListed(@AuthenticationPrincipal Jwt token, @RequestParam(defaultValue = "") String q,
			@RequestParam(name = "type", required = false) List<String> types, @RequestParam(required = false) Double lat,
			@RequestParam(required = false) Double lon, @RequestParam(required = false) Integer radiusKm,
			@RequestParam(required = false) String sort, @RequestParam(required = false) String role) {
		Boolean leading = role == null || role.isBlank() ? null : switch (role) {
			case "lead" -> true;
			case "member" -> false;
			default -> throw badRequest("role must be lead or member");
		};
		return this.service.list(filter(q, types, lat, lon, radiusKm, sort, token.getSubject(), leading), 0, MAX_MINE)
			.stream()
			.limit(MAX_MINE)
			.toList();
	}

	/** More groups than anyone is in. */
	static final int MAX_MINE = 200;

	private static GroupFilter filter(String q, List<String> types, Double lat, Double lon, Integer radiusKm,
			String sort, String member, Boolean leading) {
		// A name or a town is short; anything longer is cut, not refused.
		String query = q.strip().length() > MAX_QUERY_LENGTH ? q.strip().substring(0, MAX_QUERY_LENGTH) : q.strip();
		List<String> kinds = types == null ? List.of() : types;
		if (kinds.size() > 10 || kinds.stream().anyMatch((type) -> !type.matches(CommunityRequest.ACTIVITY))) {
			throw badRequest("unknown activity type");
		}
		GroupFilter.Near near = null;
		if (lat != null || lon != null || radiusKm != null) {
			if (lat == null || lon == null || radiusKm == null) {
				throw badRequest("lat, lon and radiusKm go together");
			}
			try {
				near = new GroupFilter.Near(lat, lon, radiusKm);
			}
			catch (IllegalArgumentException ex) {
				throw badRequest(ex.getMessage());
			}
		}
		GroupFilter.Sort order = sort == null || sort.isBlank() ? null : switch (sort) {
			case "members" -> GroupFilter.Sort.MEMBERS;
			case "new" -> GroupFilter.Sort.NEW;
			case "name" -> GroupFilter.Sort.NAME;
			default -> throw badRequest("sort must be members, new or name");
		};
		return new GroupFilter(query, kinds, near, order, member, leading);
	}

	private static ResponseStatusException badRequest(String message) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
	}

	@GetMapping("/v1/communities/{slug}")
	Views.Page page(@PathVariable String slug) {
		return this.service.page(slug);
	}

	@GetMapping("/v1/communities/{slug}/me")
	Views.Standing standing(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return this.service.standing(token, slug);
	}

	@GetMapping("/v1/communities/{slug}/members")
	List<Views.Member> members(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return this.service.members(token, slug);
	}

	@GetMapping("/v1/me/communities")
	List<Views.Standing> mine(@AuthenticationPrincipal Jwt token) {
		return this.service.mine(token);
	}

	@PostMapping("/v1/communities")
	ResponseEntity<Views.Page> create(@AuthenticationPrincipal Jwt token, @Valid @RequestBody CommunityRequest request) {
		Views.Page created = this.service.create(token, request);
		return ResponseEntity.created(URI.create("/v1/communities/" + created.slug())).body(created);
	}

	@PutMapping("/v1/communities/{slug}")
	Views.Page update(@AuthenticationPrincipal Jwt token, @PathVariable String slug,
			@Valid @RequestBody CommunityRequest request) {
		return this.service.update(token, slug, request);
	}

	@PostMapping("/v1/communities/{slug}/join")
	Views.Standing join(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return this.service.join(token, slug);
	}

	@PostMapping("/v1/communities/{slug}/leave")
	Views.Standing leave(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return this.service.leave(token, slug);
	}

	@PostMapping("/v1/communities/{slug}/members/{userId}/role")
	ResponseEntity<Void> role(@AuthenticationPrincipal Jwt token, @PathVariable String slug, @PathVariable String userId,
			@Valid @RequestBody RoleRequest request) {
		this.service.setRole(token, slug, userId, request.role());
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/v1/communities/{slug}/members/{userId}/remove")
	ResponseEntity<Void> remove(@AuthenticationPrincipal Jwt token, @PathVariable String slug, @PathVariable String userId) {
		this.service.remove(token, slug, userId);
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/v1/communities/{slug}/transfer")
	ResponseEntity<Void> transfer(@AuthenticationPrincipal Jwt token, @PathVariable String slug,
			@Valid @RequestBody TransferRequest request) {
		this.service.transfer(token, slug, request.userId());
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/v1/communities/{slug}/close")
	ResponseEntity<Void> close(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		this.service.close(token, slug);
		return ResponseEntity.noContent().build();
	}

	/**
	 * The group's picture, as WebP bytes. The frontend's server scales the upload
	 * and strips its metadata before it comes here; this checks the rest.
	 */
	@PutMapping(path = "/v1/communities/{slug}/logo", consumes = "image/webp")
	Views.Page setLogo(@AuthenticationPrincipal Jwt token, @PathVariable String slug, @RequestBody byte[] webp) {
		return this.service.setLogo(token, slug, webp);
	}

	@PostMapping("/v1/communities/{slug}/logo/remove")
	Views.Page removeLogo(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return this.service.removeLogo(token, slug);
	}

	record RoleRequest(@NotNull Role role) {
	}

	record TransferRequest(@NotBlank String userId) {
	}

}
