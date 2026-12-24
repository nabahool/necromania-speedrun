# Necromania: Trap of Darkness — Speedrunning

[По-русски](README.ru.md) · [Setup guide](livesplit/README.txt) · [Level names](livesplit/Levels.csv)

Time a fresh 20-level campaign or one post-game level in classic Windows [LiveSplit](https://livesplit.org/downloads/). The kit includes a read-only auto splitter, two layouts and blank splits for Easy, Medium and Hard.

**Compatibility** · Tested with the Russian Akella PC release and LiveSplit 1.8.37. The level names are in English. Check the executable hash in the setup guide before using another edition. Bring your own copy of the game.

## First run

1. Download the repository with **Code → Download ZIP**. Extract it to a new writable folder and open `livesplit`.
2. In LiveSplit, open `Campaign/Easy.lss` and the `Campaign.lsl` layout.
3. In **Edit Layout**, double-click **Scriptable Auto Splitter**, select `Necromania-IGT.asl`, enable **Start** and **Split**, then save the layout.
4. Choose **Compare Against → Game Time**. Start a new character on Easy. The timer starts automatically on 1-1.

| Mode | Files | After a loss |
| --- | --- | --- |
| Any% New Game | Campaign splits and layout | Retry without resetting. The loss counts. |
| Post-Game IL | IL splits and layout, completed save on the same difficulty | Reset before retrying. |

Game Time sums match times to the hundredth of a second. Replays count. Loading, cutscenes and upgrades between matches do not. On 4-5 the script reads the win event even though the game omits the final time.

Use **Save Splits** to keep your result. The script cannot verify difficulty or upgrades. Check the leaderboard rules before submitting a run.
