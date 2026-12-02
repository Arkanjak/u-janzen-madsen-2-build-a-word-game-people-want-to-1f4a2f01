# FROSTSTEP

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Arkanjak/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Arkanjak/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A one-letter word ladder with a frozen twist: climb from a start word to a
target word by changing exactly one letter per step, while the frost bans
one letter after every step. Five ladders, spare-move bonuses, hints and
undo. The game itself shows its rules, controls and wordplay on its start
screen.

## Play locally

Serve the game folder with any static file server, or run:

    node serve.ts

then open the printed localhost address in a desktop browser. No install,
no network and no build step: the game is plain files under `game/`.

## Hand in

    MAKEFUN_OUTPUT_DIR=out node main.ts

copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there.

## Controls

Type letters and press Enter to step; Backspace deletes. Mouse players can
click a letter box and then click letters on the pad. Hint suggests a step,
Undo takes back the last step.

<sub>Entered on [make.fun](https://make.fun/?ref={referral_code}&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
