Necromania: Trap of Darkness | LiveSplit 0.3
PC single player | Community practice kit

Start here
----------
Use the classic Windows version of LiveSplit (https://livesplit.org/downloads/).
The timing script was tested with LiveSplit 1.8.37 and the Russian Akella
release of Necromania.exe. The menus in this kit use English level names.
Other game releases may need different addresses. Match your file against
the game SHA-256 below before relying on this script.

1. Extract the whole ZIP to a new writable folder. Keep your previous splits.
2. Open LiveSplit. Right-click it and choose Open Splits > From File.
   For a new campaign, choose Campaign/Easy.lss, Medium.lss or Hard.lss.
   For an individual level, choose IL/<difficulty>/<level>.lss.
3. Choose Open Layout > From File. Open Campaign.lsl or IL.lsl to match.
4. Choose Edit Layout and double-click the existing Scriptable Auto Splitter.
   Browse to Necromania-IGT.asl in the folder you extracted. Enable Start
   and Split. Click OK, then Save Layout. Set the path once for each layout.
   If you move the folder, select the script again.
5. Choose Compare Against > Game Time. Open the game and use the same
   difficulty as the splits. The script does not check the difficulty or
   character. Use the same split file for all characters on that difficulty.

Try a campaign
--------------
Create a fresh character. The timer should stay at zero until 1-1 begins.
During a loss, the opponent's finishing time is added to the total and the
current split stays selected. Retry without pressing Reset. A win on the next
uncleared level advances the split. Beating 4-5 ends the run.

Game Time adds the game's own match times in hundredths, including losses
and replays. Loading screens and upgrades between matches add no time.
Opening the options menu can leave the match clock running. Real Time
remains available in LiveSplit as a separate measurement.

Individual levels (IL)
----------------------
Use an in-game character who has already finished the campaign. Select
the level matching the file. The timer starts automatically. After a loss
or abandoned attempt, use Control > Reset before retrying. Time one winning
match. The script cannot verify post-game status or upgrades.

Saving and checking
-------------------
After finishing, check the last split, use Control > Reset, update your
best times if appropriate, then use Save Splits. Back up the .lss files.
Keep a continuous recording if you plan to submit a run. Consult the rules
of the leaderboard before using this practice tool for a submission.

This script reads game state and match events. It does not change the game.
The optional diagnostics setting writes a local match log by default:
%LOCALAPPDATA%\Necromania-IGT-*.csv
The log includes UTC timestamps. Review it before sharing. A line marked
aborted_estimate uses the last available sample and needs review. Closing
the game or reloading the script mid-run loses the accumulated timing state.

Tested Necromania.exe SHA-256
7ccd1eb72069b751ec83fd6d2e7a0cb8f06666474fe6989145a9918bd412f23e

LiveSplit component documentation
https://github.com/LiveSplit/LiveSplit.AutoSplitters
