# Division Dash: game notes

Living notes for this game. Update them whenever the game changes.

## What it teaches
Long division with the standard algorithm (Divide, Multiply, Subtract, Compare, Bring down, Repeat),
plus Money Story, 2.4 Draw to Solve, 2.5 Remainders and Mixed lessons. Levels: 1-digit and 2-digit divisors.

## The fun (core loop)
Drag or type a guess, check it by multiplying, subtract, bring down. Support fades across a round:
Watch and drag along, then Hints on, then On your own.

## Lab mode
Open `games/division-dash/?lab` (teacher only). Sliders change the game live:
problems per round, how many problems use each support level, divisor and quotient ranges,
dividend limits, remainders share, Mixed share, star cutoffs, board size.
Rounds played in lab mode are not saved or sent to the Arcade Stars form.
When a setup feels right, press **Copy settings** and paste it to Claude to make it the new default
(the defaults are `LAB_DEF` near the top of the game script).

## Current defaults
6 problems: 1 watch, 2 hints, 3 on your own. Level 1: divisor 3 to 9, quotient 24 to 480.
Level 2: divisor 12 to 48, quotient 13 to 99 (35% get 101 to 260). Dividend 100 to 9,999.
At least 2 divide steps, no 0 in the quotient. Half of Long Division problems have a remainder.
Stars: 90% / 75% / 60% right on the first try.

## Known problems / ideas
- Money Story ranges are not in the lab yet.

## Versions
- Dec 15 2026: number tiles next to the problem on every screen (PR #5).
- Dec 17 2026: lab mode added.
