# Gobble Dash — Thanksgiving Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/tomoyasu-muse/turkey-run-game-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/tomoyasu-muse/turkey-run-game-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original turkey escape game for the [make.fun bounty "Make the best turkey escape game"](https://make.fun/bounty/turkey-run-game-01): it is Thanksgiving morning, the oven is hot and the carving knife is out — and you are the turkey. Outrun the farmer across the farmyard, through the cornfield and into the forest. Reach 1000 m and you are free.

## The game

A side-scrolling escape runner, drawn on one Canvas 2D with no libraries and no network requests — every file it loads lives under `game/`, and its sounds are synthesized with the Web Audio API.

- **Three zones, one run:** the farmyard (farmhouse, red barn, silo, fences), the cornfield (tall corn rows and a scarecrow) and the pine forest (falling autumn leaves), under a warm Thanksgiving sunset with drifting clouds and birds.
- **The turkey in frame:** a big hand-drawn bird with a fanned tail, wattle and running legs, wing flap on jump, dust puffs at its feet and a feather burst on every hit.
- **The farmer behind you:** straw hat, red shirt, blue overalls and a pitchfork, gaining whenever you dawdle. The FARMER bar in the HUD shows how close he is — let it fill and he grabs you by the tail feathers.
- **Dodge the dinner:** jump fences, hay bales and the glowing oven; slide under thrown carving knives; sidestep the knives falling from the sky; mud puddles slow you down and let the farmer close in.
- **Eat to escape:** corn +10, pumpkin seeds +25, golden feather +50 and a speed rush. Every pickup also buys a little distance from the farmer.

Three hits and you are caught — Thanksgiving dinner it is. Reach 1000 m and the forest swallows you: ESCAPED!

## Controls

| Input | Action |
| --- | --- |
| ← / → or A / D | Move left / right |
| ↑ / W / Space / click | Jump |
| ↓ / S | Slide (duck under thrown knives) |
| Mouse | Click START / HOW TO PLAY on the title screen |
| P / Esc | Pause |
| R | Restart run |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` from any static server — it plays with no network request.

Screenshot scenes (deterministic, used for `screenshots/`): `?shot=start`, `?shot=play&seed=5`, `?shot=chase`, `?shot=escape&seed=2`, each with `&seed=N`.

## How the entry is handed in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
