# Ashen Deck — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/2380802067-glitch/ember-ashen-deck/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/2380802067-glitch/ember-ashen-deck/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

Climb 13 floors of the Ashen Spire in this [make.fun](https://make.fun) roguelike deckbuilder. Draft cards, hoard relics, read enemy intents — and dethrone the Ashen King before your deck, or your courage, runs out.

## The game

- **Branching map of rooms** — combat, elites (relic drops), rest shrines (heal or forge/upgrade a card), shops, mystery events, and the boss on floor 13. Route planning matters.
- **Turn-based card combat** — 3 Energy, draw 5, draw/discard/exhaust piles, Block, Strength/Dexterity, Vulnerable, Weak and Poison, multi-hit and area attacks, retain and exhaust cards.
- **Enemies telegraph intents** — attack (with exact damage), block, buff, poison or debuff bubbles above every foe, so every turn is a real decision.
- **32 cards** across starter/common/uncommon/rare rarities, all upgradeable; **10 relics**, **6 potions**, gold and a shop with card removal.
- **13 enemy types** including 3 elites and the Ashen King boss with a six-move pattern.
- Original canvas-drawn art and synthesized WebAudio sound — no external assets, no network requests, pure vanilla JS.

## How to play

- **Mouse:** click a glowing map node to move; click a card in your hand to play it (targeted cards then ask you to click an enemy); click potions in the top bar to use them; click END TURN when done.
- **Keyboard:** `1`–`9` play cards, `E` / `Enter` end turn, `D` view deck, `H` help, `M` mute, `Esc` cancel.
- Win fights to draft 1 of 3 cards. Elites drop relics. Rest shrines heal 30% or upgrade a card. Reach floor 13 and slay the Ashen King to win the run.

## Run it

Serve the `game/` folder with any static HTTP server and open it in a desktop browser:

```sh
npx serve game        # or: python3 -m http.server -d game 8080
```

Then open the printed URL. Screenshot scenes are built in: `?shot=1` combat, `?shot=2` map, `?shot=3` card reward, `?shot=4` boss.

To produce the make.fun hand-in bundle (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node.js 22.18+. MIT licensed — see `LICENSE`.
