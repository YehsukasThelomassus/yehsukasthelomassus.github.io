# Keeping the catalogue current

The source of truth is `projects.json`. One primary page per approved public repository is eligible for activity. Secondary pages share the primary repository. A null repository means public description only. Treat project metadata as reviewed source, as some fields contain markup.

## Refreshing the public snapshot

1. Read the current catalogue and both public default branches. Use only listed public repositories owned by YehsukasThelomassus. Count each repository once. Ignore the profile and website. Never infer permission to list a new project from a push.
2. Sum GitHub stars and forks. Count published releases across all result pages, excluding drafts and prereleases. Keep zero counts. If a read fails or a repository becomes private, hold publication and review the change.
3. For recent work, group by primary page. Ignore explicitly paused or archived projects, bots, merge noise, documentation, generated changes and housekeeping. Rank by the most recent substantive code, test or release event in the past 30 days. Use at most three primary slugs. If there are none, use an empty array.
4. Update `pulse.json` only if a value changed. Its ISO date records the snapshot change. In the profile README replace only the line between the focus markers with matching page links. Use the existing blob version and check the result. Respect branch protection. Never put issue text, commit messages, account IDs, dates of private work or unpublished projects into either output.

## Adding a project

Review source rights, credit, feature claims, the availability of the software and the artwork first. Add one primary record, give it a stable URL and choose an existing filter category. Set `paused` when development stops. Update CSS, artwork, tests and the profile gallery together. Preserve old incoming links. Use `node tools/build.cjs` then `node tools/test.cjs` and check mobile, dark mode and keyboard navigation. New features need explicit review before changing any privacy promise.

This is a static site. Neither the builder nor the client needs a secret. Do not put credentials, local paths, private research or user data in this repository.

## Public demos

Run `node tools/demo.cjs ../null-search` from the portfolio checkout to refresh the synthetic, offline browser preview. Check its network restrictions and Apache licence files on every update. The installed studio is the canonical implementation.

Archive leads belong in the JazzTube issue form. Never ingest issues automatically. Only add reviewed, public, non-sensitive records in `archive/catalogue.json` with a stable id, title, performer, year (all strings), canonical HTTPS source and state "reviewed". Keep a record out when provenance is uncertain. Only enable streaming with explicit authority, a reviewed public HTTPS media host, public HTTPS rights documentation and an ISO expiry. Set the fields playback, rights, streamApproved and expires only after that review. Remove disputed entries immediately for review. Keep confidential evidence off GitHub. Never include access tokens, private URLs, peer identifiers or media. Test with fictional entries only.
