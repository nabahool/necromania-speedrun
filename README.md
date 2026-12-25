# Necromania: Trap of Darkness — Speedrunning

**[Download LiveSplit kit 0.3 (ZIP)](https://github.com/nabahool/necromania-speedrun/releases/download/v0.3/Necromania-LiveSplit-0.3-EN.zip)**

[Keys, doors and bot behavior](https://nabahool.github.io/necromania-speedrun/maps/key-starts.html)

[Russian guide](README.ru.md) · [Setup guide](livesplit/README.txt) · [Level names](livesplit/Levels.csv)

Time a fresh 20-level campaign or one post-game level in classic Windows [LiveSplit](https://livesplit.org/downloads/). The kit includes a read-only auto splitter, two layouts and blank splits for Easy, Medium and Hard.

**Compatibility** · Tested with the Russian Akella PC release and LiveSplit 1.8.37. The level names are in English. Check the executable hash in the setup guide before using another edition. Bring your own copy of the game.

## First run

1. Extract the LiveSplit kit ZIP above to a new writable folder and open the extracted folder.
2. In LiveSplit, open `Campaign/Easy.lss` and the `Campaign.lsl` layout.
3. In **Edit Layout**, double-click **Scriptable Auto Splitter**, select `Necromania-IGT.asl`, enable **Start** and **Split**, then save the layout.
4. Choose **Compare Against → Game Time**. Start a new character on Easy. The timer starts automatically on 1-1.

| Mode | Files | After a loss |
| --- | --- | --- |
| Any% New Game | Campaign splits and layout | Retry without resetting. The loss counts. |
| Post-Game IL | IL splits and layout, completed save on the same difficulty | Reset before retrying. |

Game Time sums match times to the hundredth of a second. Replays count. Loading, cutscenes and upgrades between matches do not. On 4-5 the script reads the win event even though the game omits the final time.

Use **Save Splits** to keep your result. The script cannot verify difficulty or upgrades. Check the leaderboard rules before submitting a run.

## Example run

[All 20 Post-Game ILs on Easy with the Skeleton Warrior](https://www.youtube.com/watch?v=BJhojolD-SQ) · **29:46.62 combined IGT**

Each level was run separately with a character who had already completed the campaign on Easy. The time is the sum of the 20 individual runs. Use the video chapters to jump to a level.

## Maps and mechanics

For offline use, download the repository with **Code → Download ZIP**. Extract it and open `maps/key-starts.html` in a browser. The timer ZIP contains only the LiveSplit kit. All 20 levels open with backgrounds rendered from the game assets. Choose **Schematic** for the schematic view and **Map** to restore the artwork.

- [Key locations](https://nabahool.github.io/necromania-speedrun/maps/key-starts.html) show possible starting locations. Choose a level and floor, then a SkullKey part or door key. A bot may have moved the key by the time you arrive.
- **Hiding spots** predict where a bot might hide keys. Click the cell where it made the decision. The list ranks candidates, and the bot can skip unavailable ones. This prediction comes from static analysis of the Akella release and still needs verification against recorded gameplay.
- Enable **Bot routes** and select a pink start number to see three estimated search targets at the start of a match. The model keeps every key door closed.

### Why sprint mana varies

On 1-1 Easy, a Skeleton Warrior with speed 176 covered 418 units in 1.42–1.44 seconds of Game Time. The slower update rate cost 1.55 mana versus 2.59 at the faster rate, about 40% less. This comparison comes from five single-run timer settings in a Windows 11 ARM virtual machine, including four modified test copies. It does not establish a recommended frame cap. Recording at 60 FPS alone tells you little about game updates per second of Game Time.
