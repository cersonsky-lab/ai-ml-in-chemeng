# CBE 562: AI/ML in Chemical Engineering (Spring 2027), course site

Static site, served by GitHub Pages from the root of the `main` branch.

- `index.html`: the whole site (hash-routed tabs)
- `notes/`: student lecture PDFs (public)
- `instructor/`: instructor decks, **encrypted**; they open only through the Instructor tab with an access code
- `tools/instructor_access.mjs`: create and cancel access codes (see `CLAUDE.md`)

Preview locally: `python3 -m http.server 8000`, then open http://localhost:8000
(the unlock needs http(s) or localhost, not a `file://` page).
