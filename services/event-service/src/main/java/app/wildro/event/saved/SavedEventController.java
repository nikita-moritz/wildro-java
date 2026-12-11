package app.wildro.event.saved;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import app.wildro.event.domain.Event;
import app.wildro.event.read.EventCard;
import app.wildro.event.read.FilterParams;

/**
 * {@code /v1/own/saved}: the events a signed-in person keeps for later. Reached
 * only through the frontend's server, with the person's elvix JWT; the person is
 * the token's subject and nobody else's list is reachable.
 */
@RestController
@RequestMapping("/v1/own/saved")
class SavedEventController {

	private final SavedEvents saved;

	SavedEventController(SavedEvents saved) {
		this.saved = saved;
	}

	/** The saved events still public that pass the feed's filters, as cards, soonest first. */
	@GetMapping
	List<EventCard> list(@AuthenticationPrincipal Jwt token, @RequestParam String locale, FilterParams filter) {
		requireLocale(locale);
		return this.saved.cards(token.getSubject(), locale, filter.toFilter());
	}

	static void requireLocale(String locale) {
		if (!Event.LOCALES.contains(locale)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "locale must be one of " + Event.LOCALES);
		}
	}

	/** Just the addresses, for the buttons: which of the events on a page are saved. */
	@GetMapping("/slugs")
	List<String> slugs(@AuthenticationPrincipal Jwt token) {
		return this.saved.slugs(token.getSubject());
	}

	@PutMapping("/{slug}")
	ResponseEntity<Void> save(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		return switch (this.saved.save(token.getSubject(), slug)) {
			case SAVED -> ResponseEntity.noContent().build();
			case NOT_FOUND -> ResponseEntity.notFound().build();
			case FULL -> ResponseEntity.status(HttpStatus.CONFLICT).build();
		};
	}

	@DeleteMapping("/{slug}")
	ResponseEntity<Void> forget(@AuthenticationPrincipal Jwt token, @PathVariable String slug) {
		this.saved.forget(token.getSubject(), slug);
		return ResponseEntity.noContent().build();
	}

}
