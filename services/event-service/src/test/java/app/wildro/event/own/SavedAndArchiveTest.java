package app.wildro.event.own;

import static app.wildro.event.own.People.person;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import app.wildro.event.TestcontainersConfiguration;

/** Saved events and the archive (owner's call, 2026-12-11): whose list is whose, and what passed. */
@Import({ TestcontainersConfiguration.class, OwnTestConfiguration.class })
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SavedAndArchiveTest {

	private static final Instant IN_A_WEEK = Instant.now().plus(Duration.ofDays(7)).truncatedTo(ChronoUnit.HOURS);

	@Autowired
	private MockMvc mvc;

	@Autowired
	private FakeWriters writers;

	@Autowired
	private JdbcClient jdbc;

	@BeforeEach
	void reset() {
		this.writers.reset();
	}

	@Test
	void aGuestHasNoSavedList() throws Exception {
		this.mvc.perform(get("/v1/own/saved/slugs")).andExpect(status().isUnauthorized());
	}

	@Test
	void savingIsPerPersonAndForgettingUndoesIt() throws Exception {
		String slug = publish("Morgenrunde im Venn");

		this.mvc.perform(put("/v1/own/saved/" + slug).with(person("u2"))).andExpect(status().isNoContent());
		// Twice is the same as once.
		this.mvc.perform(put("/v1/own/saved/" + slug).with(person("u2"))).andExpect(status().isNoContent());

		this.mvc.perform(get("/v1/own/saved/slugs").with(person("u2"))).andExpect(jsonPath("$[0]").value(slug));
		this.mvc.perform(get("/v1/own/saved").with(person("u2")).param("locale", "de"))
			.andExpect(jsonPath("$[0].slug").value(slug))
			.andExpect(jsonPath("$[0].name").value("Morgenrunde im Venn"));
		this.mvc.perform(get("/v1/own/saved/slugs").with(person("u3"))).andExpect(jsonPath("$").isEmpty());

		this.mvc.perform(delete("/v1/own/saved/" + slug).with(person("u2"))).andExpect(status().isNoContent());
		this.mvc.perform(get("/v1/own/saved/slugs").with(person("u2"))).andExpect(jsonPath("$").isEmpty());
	}

	@Test
	void aDraftCannotBeSaved() throws Exception {
		String slug = slugOf(this.mvc.perform(post("/v1/own/events").with(person("u1"))
			.contentType(MediaType.APPLICATION_JSON)
			.content(body("Entwurf im Venn", IN_A_WEEK))).andReturn().getResponse().getContentAsString());
		this.mvc.perform(put("/v1/own/saved/" + slug).with(person("u2"))).andExpect(status().isNotFound());
	}

	@Test
	void theArchiveHoldsWhatPassedAndTheFeedDoesNot() throws Exception {
		String passed = publish("Herbstrunde im Venn");
		this.jdbc.sql("UPDATE events SET starts_at = now() - interval '3 days', passes_at = now() - interval '2 days'"
				+ " WHERE slug = :slug")
			.param("slug", passed)
			.update();

		this.mvc.perform(get("/v1/events/archive").param("locale", "de"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.items[?(@.slug == '" + passed + "')]").exists());
		this.mvc.perform(get("/v1/events").param("locale", "de"))
			.andExpect(jsonPath("$.items[?(@.slug == '" + passed + "')]").doesNotExist());
	}

	@Test
	void theSavedListAndTheArchiveTakeTheFeedsFilters() throws Exception {
		String slug = publish("Abendrunde im Venn");
		this.mvc.perform(put("/v1/own/saved/" + slug).with(person("u2"))).andExpect(status().isNoContent());

		this.mvc.perform(get("/v1/own/saved").with(person("u2")).param("locale", "de").param("type", "HIKING"))
			.andExpect(jsonPath("$[0].slug").value(slug));
		this.mvc.perform(get("/v1/own/saved").with(person("u2")).param("locale", "de").param("type", "CYCLING"))
			.andExpect(jsonPath("$").isEmpty());
		this.mvc.perform(get("/v1/own/saved").with(person("u2")).param("locale", "de").param("q", "Abendrunde"))
			.andExpect(jsonPath("$[0].slug").value(slug));

		this.jdbc.sql("UPDATE events SET starts_at = now() - interval '3 days', passes_at = now() - interval '2 days'"
				+ " WHERE slug = :slug")
			.param("slug", slug)
			.update();
		this.mvc.perform(get("/v1/events/archive").param("locale", "de").param("type", "CYCLING"))
			.andExpect(jsonPath("$.items[?(@.slug == '" + slug + "')]").doesNotExist());
		this.mvc.perform(get("/v1/events/archive").param("locale", "de").param("type", "HIKING"))
			.andExpect(jsonPath("$.items[?(@.slug == '" + slug + "')]").exists());
		this.mvc.perform(get("/v1/events/archive").param("locale", "de").param("type", "SWIMMING_IN_LAVA"))
			.andExpect(status().isBadRequest());
	}

	@Test
	void mineHoldsOnesOwnDraftsButOthersOnlyThroughTheirPublicGroupEvents() throws Exception {
		String draft = slugOf(this.mvc.perform(post("/v1/own/events").with(person("u1"))
			.contentType(MediaType.APPLICATION_JSON)
			.content(body("Mein Entwurf", IN_A_WEEK))).andReturn().getResponse().getContentAsString());
		String published = publish("Meine Runde");

		this.mvc.perform(get("/v1/own/mine").with(person("u1")).param("locale", "de"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[?(@.card.slug == '" + draft + "')].status").value("DRAFT"))
			.andExpect(jsonPath("$[?(@.card.slug == '" + published + "')].status").value("PUBLISHED"));
		this.mvc.perform(get("/v1/own/mine").with(person("u1")).param("locale", "de").param("q", "Entwurf"))
			.andExpect(jsonPath("$[?(@.card.slug == '" + published + "')]").doesNotExist())
			.andExpect(jsonPath("$[?(@.card.slug == '" + draft + "')]").exists());
		// Someone else sees neither: these are not events of any group of theirs.
		this.mvc.perform(get("/v1/own/mine").with(person("u2")).param("locale", "de"))
			.andExpect(jsonPath("$").isEmpty());
		this.mvc.perform(get("/v1/own/mine").param("locale", "de")).andExpect(status().isUnauthorized());
	}

	private String publish(String name) throws Exception {
		String json = this.mvc.perform(post("/v1/own/events").with(person("u1"))
			.param("publish", "true")
			.contentType(MediaType.APPLICATION_JSON)
			.content(body(name, IN_A_WEEK)))
			.andExpect(status().isCreated())
			.andReturn()
			.getResponse()
			.getContentAsString();
		return slugOf(json);
	}

	private static String slugOf(String json) {
		return json.replaceAll(".*\"slug\":\"([^\"]+)\".*", "$1");
	}

	private static String body(String name, Instant startsAt) {
		return """
				{"locale":"de","name":"%s","placeName":"Monschau, Deutschland",
				 "description":"Eine Runde durchs Hohe Venn, etwa 12 km.","activityType":"HIKING",
				 "difficulty":"EASY","startsAt":"%s","latitude":50.5547,"longitude":6.2425,
				 "eventLinks":["https://t.me/example_group"]}
				""".formatted(name, startsAt);
	}

}
