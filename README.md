# turkey-trouble

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dftaufiq/turkey-trouble/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dftaufiq/turkey-trouble/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and the farmer has sharpened the carving knife. You
are the turkey. Slip out of the farmyard, through the barn, and out of the
kitchen itself — without ever being seen.

**Turkey Trouble** is a top-down stealth escape game: move freely through each
room, collect 3 golden corn to unlock the gate, and reach it before the farmer
catches you. He patrols, he hears you running, he chases when he spots you —
and when he loses you, he searches the last place he saw you. Hide in the hay
bales (or the flour sacks in the kitchen) until his "?" fades. Gobble to lure
him to the wrong side of the room — if you dare.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network — `game/index.html` also opens straight from the files.

## Play

- **WASD / arrow keys** — move
- **SHIFT** — sneak (slower, quieter, harder to spot)
- **SPACE** — gobble: a loud lure that pulls the farmer toward you
- **Mouse** — menus and buttons
- **P** — pause, **M** — sound on/off, **R** — run again

## The game

- Three arenas with their own art and dangers: the farmyard (rolling
  pumpkin), the barn (two farmers, pitchfork racks), the kitchen (hot oven
  tiles, a swinging carving knife).
- A farmer AI with four visible states: patrol, suspicious (?), chase (!),
  search — with a vision cone, a detection meter, and hearing.
- Hide spots, a lure, pickups (corn, feathers, golden corn), a gate that only
  opens at 3/3 golden corn, and a ghost bonus for finishing a level unseen.
- Title screen, live run with HUD (objective, status, timer, score, lives),
  caught / escaped end screens with restart.
- Synthesised sound (Web Audio, no files): gobbles, pickups, alarms, fanfare.

Built for the [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)
bounty on make.fun. MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bqc0tvks&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
