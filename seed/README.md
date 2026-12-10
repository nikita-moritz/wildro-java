# Dev test events

`dev-test-events.json` fills the demo database behind wildro.nikone.dev with
seventeen events so the read API and the frontend can be built and checked
against something realistic. **Never import it anywhere but dev.**

They are test artifacts and marked as such, so they can be removed in one go:

- every slug starts with `test-`;
- every organiser is invented;
- every source link points at `example.org`, the domain reserved for examples;
- the audit log names the operator `claude-test-seed`.

The places and coordinates are real, because the map cannot be checked
otherwise. The set covers the cases a list and a card have to get right: two
past events, one cancelled (cancelled by command after the import, since an
import never cancels), one draft, one spanning two days, one recurring with no
date in its slug, events in Belgium and the Netherlands for country names in
three languages, and one on 25 October 2026, the day summer time ends, where
the offset changes from `+02:00` to `+01:00`.

```sh
scripts/events.sh dev import seed/dev-test-events.json --operator claude-test-seed           # dry run
scripts/events.sh dev import seed/dev-test-events.json --operator claude-test-seed --write
scripts/events.sh dev cancel test-abgesagt-venn-sonnenaufgang --operator claude-test-seed \
  --confirm test-abgesagt-venn-sonnenaufgang
```

Importing again is safe: every event comes back `UNCHANGED`.

# Test people and groups (java stand)

`test-users.sql` and `test-communities.sql` give java.wildro.app 50 people and
10 groups to design the group pages against (owner's call, 2026-12-10): groups
of 3 to 29 members, one owner and up to three admins each, eight in German, one
in English and one in Russian. Nikita (`nikita_m`) is admin of one and member
of two, so his own pages have something to show.

- The people's ids start with `test-user-`. They are no elvix ids, so nobody can
  sign in as them; they exist as rows for member lists and counts.
- Every group slug starts with `test-` and the group carries the `test` flag, so
  the site shows the "Test" badge.
- The audit log names the operator `claude-test-seed`.

Both files delete what they wrote before, so running them again is safe. Load
each into its own service's database, then revalidate `communities:list` and
the `community:<slug>` tags (frontend `/api/revalidate`), or wait for the cache.

```sh
psql <users database> -v ON_ERROR_STOP=1 -f seed/test-users.sql
psql <communities database> -v ON_ERROR_STOP=1 -f seed/test-communities.sql
```

`test-community-events.sql` gives the groups 28 events of their own in the
events database: two to four upcoming each, two past ones, and in Gravel
Dreiländereck two written by Nikita, one of them a draft. The community ids in
it are the ones the communities database gave the groups; after re-running
`test-communities.sql` they change, so look them up and regenerate. Then
revalidate `events:feed`, `events:map`, the `community:<slug>` tags and the
`event:<slug>` tags.

To remove them: `DELETE FROM events WHERE slug LIKE 'test-%' AND owner_community_id IS NOT NULL;`
in the events database. `DELETE FROM users WHERE id LIKE 'test-user-%';` in the users
database, `DELETE FROM communities WHERE slug LIKE 'test-%';` and
`DELETE FROM audit_log WHERE actor = 'claude-test-seed';` in the communities one.
