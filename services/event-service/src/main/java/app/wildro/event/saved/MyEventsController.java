package app.wildro.event.saved;

import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import app.wildro.event.read.EventReader;
import app.wildro.event.read.EventReader.MyEventCard;
import app.wildro.event.read.FilterParams;

/**
 * {@code /v1/own/mine}: one person's events as cards, for the "mine" tab of the
 * events (owner's call, 2026-12-11), with the same filters as the feed. What the
 * person wrote or owns, in any state, and the public events of their groups,
 * which the frontend reads from their memberships and passes as {@code group}.
 */
@RestController
@RequestMapping("/v1/own/mine")
class MyEventsController {

	/** More groups than anyone is active in; the address stays bounded. */
	static final int MAX_GROUPS = 100;

	private final EventReader reader;

	MyEventsController(EventReader reader) {
		this.reader = reader;
	}

	@GetMapping
	List<MyEventCard> list(@AuthenticationPrincipal Jwt token, @RequestParam String locale,
			@RequestParam(name = "group", required = false) Set<Long> groups, FilterParams filter) {
		SavedEventController.requireLocale(locale);
		Set<Long> mine = groups == null ? Set.of() : groups;
		if (mine.size() > MAX_GROUPS) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "at most " + MAX_GROUPS + " groups");
		}
		return this.reader.mine(token.getSubject(), mine, locale, filter.toFilter());
	}

}
