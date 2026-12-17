# Mr. Dallas math practice (static copy)

School-safe copy of the Teacher Dallas Math Arcade: hub with the Number Realm map (`index.html`),
the 2D runner (`runner.html`), the 3D lane runner (`lane.html`), and all 14 games under `games/<game>/`.

School-safe means: play tracking (TD-TRACK) sends only a climber-code hash and game results to the class Form, no names;
no student data, and no links to private pages (the Realm Arena button is hidden).
Old links like `/division-dash/` redirect to `/games/division-dash/`. The older lean hub is at `classic.html`.

## How we change games (versions and the lab)

- This repo is the home for game source. Every change goes on its own branch and pull request;
  merging is the save. To undo a change, revert its pull request. No more `*.before-*.html` copies.
- Big milestones get a tag such as `division-dash-v3-phone-layout`, so any version can be found again.
- Each game keeps a `GAME-NOTES.md` (what's fun, problems, ideas, lab defaults).
- Lab mode: add `?lab` to a game link (for example `games/division-dash/?lab`) to open a teacher-only
  tuning panel (`games/_lab/td-lab.js`). Students never load it, and lab rounds are not sent to the form.
  Division Dash is the first game with a lab.
