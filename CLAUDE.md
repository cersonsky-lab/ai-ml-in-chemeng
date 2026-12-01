# Working notes for Claude Code: CBE 562 course site

This repo is the public course website for CBE 562 (AI/ML in Chemical Engineering, UW-Madison, Spring 2027,
instructor Rose Cersonsky). It is a static site deployed by GitHub Pages from `main` (root).

## Standing instruction from the instructor
After **every edit**, commit with a short descriptive message and **push to `main`**. Check `git status` first so
only intended files are committed. Never force-push.

## Layout
- `index.html`: single page; tabs are `<section data-view="...">` shown by a hash router: `#overview #schedule #notes
  #grading #project1 #project2 #project2-N (N=1..10) #policies #instructor`.
- `notes/CBE562_Lxx_notes.pdf`: student PDFs, linked from the Lecture notes table: `<a class="btn" href="notes/CBE562_L05_notes.pdf" download>`.
- `instructor/Lxx.json`: instructor decks encrypted with a master key (AES-256-GCM). Each person has their own access
  code, which unlocks the master key (PBKDF2-SHA256, 600k iterations). The wrapped keys and page logic are in the last `<script>` of `index.html`.
- `tools/instructor_access.mjs`: manages the access codes (below).

## Project 2 content (edit in one place)
Near the bottom of `index.html`: a block `var P2=[]; ... P2[0].title=...`. Per project `P2[i]` (i=0..9):
`title`, `by` (proposer), `group`, `slot`, `desc` (plain text; blank line = new paragraph), `descLinks` (`[{label,url}]`),
`results`, `resultsLinks`. A titled project shows its title on its card; empty ones show "Project 2.N / Title to be announced".
Project 2.1: SARS-CoV-2 deletion variants (John Yin). 2.2: Natural Lotion Optimization (Brian Gettelfinger, Procter & Gamble). 2.3: Digital Twins (Prof. Victor Zavala and Dr. Angan Mukherjee).
The project proposal form is linked from the Project 2 tab.

## Access codes for the Instructor tab
Codes look like `ABCD-EFGH-IJKL-MNOP-QRST`. Plaintext decks live in `private/instructor/` and codes in `private/codes.json`
(both gitignored). Commands (Node 18+):
- `node tools/instructor_access.mjs list`
- `CBE562_CODE='<owner code>' node tools/instructor_access.mjs init owner` (first time: records the owner's code)
- `node tools/instructor_access.mjs new-code "<label>"`: creates a code, updates `index.html`, prints the code once.
- `node tools/instructor_access.mjs revoke <id>`: cancels a code (the first group of the code is its id), rotates the master
  key and re-encrypts every deck. Needs `private/codes.json` to contain every remaining code.
- `node tools/instructor_access.mjs reencrypt`: after adding or updating decks in `private/instructor/`.
After any of these, commit `index.html` and `instructor/*.json` and push. Also add a new lecture to the `ILECT` array
(`[number, "date", "title"]`) and its student row in the Lecture notes table.

## Hard rules
- **Never commit** access codes, plaintext instructor PDFs, LaTeX sources, or anything in `private/`. Do not print codes
  except when creating one, and do not ask the instructor to paste a code into chat.
- The footer reads "CBE 562 · Spring 2027 · © 2026 Rose Cersonsky" and the Apr 9 "presentation order set" milestone was removed on purpose; keep both.
- Do not add the UW-Madison logo or wordmark unless the instructor supplies approved artwork.
- Keep the UW-Madison look: Badger Red `#c5050c`, charcoal `#282728`, grays, white; Red Hat Display (headings) and
  Red Hat Text (body); keep the dark-mode variables and relative links (the site may live under a sub-path).
- Settled decisions (do not regress): grading totals 105% (extra 5% left as slack); groups that sign up for an early
  Project 2 slot drop their **two** lowest problem sets instead of one; no teaching assistant assigned; office hours
  EH 3004 (booking link in the header); class MWF 1:20-2:10 pm, EH 2239; guest lecturers Carl Simon Adorf (NVIDIA, LLMs and
  agentic workflows) and Joel Paulson (UW-Madison, RL and optimization).

## Testing
Serve with `python3 -m http.server 8000`, click through every tab, and test the Instructor unlock over http, not `file://`.
