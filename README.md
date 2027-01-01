# Daniel’s projects

[Open the portfolio](https://yehsukasthelomassus.github.io/) · [JazzTube setup guide](https://yehsukasthelomassus.github.io/jazztube/) · [GitHub profile](https://github.com/YehsukasThelomassus)

A curated catalogue in plain HTML, CSS and JavaScript. GitHub Pages serves the root of `main`. All essential content works without JavaScript.

## Keeping it current

- Edit `tools/projects.json` for descriptions, links and project order. Only listed projects appear. The JazzTube guide has its own template at `tools/jt.html`.
- Run `node tools/build.cjs` to refresh the HTML and sitemap. Commit the generated files along with the source. There are no package dependencies.
- Pass the local path of the [profile checkout](https://github.com/YehsukasThelomassus/YehsukasThelomassus) as an optional argument to also refresh its README gallery. Review both diffs before pushing.
- New artwork needs a matching CSS class in `style.css`, a social card in `assets/cards` and a matching profile thumbnail. Review filter categories and links when adding projects.
- Run `python -m http.server 8000` here to preview the clean directory links. The builder checks local links, headings, artwork and filter categories, and versions CSS and JavaScript when their contents change.

The site remembers theme and layout locally. Selecting **Check latest change** asks GitHub’s public API for one commit. The same-origin `pulse.json` supplies counts and public focus. There are no analytics or third-party requests on page load. [Update rules](tools/MAINTENANCE.md) · [Privacy and security](SECURITY.md)

© 2026–2027 YehsukasThelomassus. Please ask before reusing original artwork, text or design outside statutory permissions. Repository-specific licences govern linked projects. No rights to recordings or private software are offered.

Geist is distributed under the [SIL Open Font License](assets/Geist-OFL.txt).
