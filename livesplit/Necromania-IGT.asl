// Necromania Akella (PC), practice build 0.3. Single player, read only.
// Every campaign segment includes every attempt since the last split.
// No wall-clock interpolation: Game Time always comes from engine ticks.
state("Necromania")
{
    int   clockCs    : 0x1F2090;
    byte  menu       : 0x14F4D4;
    byte  network    : 0x14F600;
    byte  ended      : 0x14F060;
    byte  mapIndex   : 0x7ACECE6;
    byte  cleared    : 0x7ACECE2;
    short eventCount : 0x3A6D28;
    int   formatCode : 0x0A7A42;
    int   winCode    : 0x1257C7;
    int   addCode    : 0x14C586;
}

startup
{
    settings.Add("diagnostics", true, "Write a local match log in %LOCALAPPDATA%");
}

init
{
    vars.active = false;
    vars.armed = false;
    vars.tracking = false;
    vars.total = 0L;
    vars.last = 0;
    vars.stage = -1;
    vars.checkedCount = 0;
    vars.path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "Necromania-IGT-" + DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fff") + ".csv");
    vars.logOK = true;
    vars.log = (Action<string,int>)((label, amount) => {
        if (settings["diagnostics"] && vars.logOK)
        {
            try {
                string file = vars.path;
                if (!File.Exists(file))
                    File.WriteAllText(file,"utc,event,map,match_cs,total_cs\r\n");
                File.AppendAllText(file, string.Format("{0:O},{1},{2},{3},{4}\r\n",
                    DateTime.UtcNow, label, (int)vars.stage+1, amount, (long)vars.total + amount));
            } catch (Exception e) { vars.logOK = false; print(e.Message); }
        }
    });
}

onReset
{
    vars.tracking = false;
    vars.active = false;
    vars.armed = false;
    vars.total = 0L;
    vars.last = 0;
}

update
{
    vars.begin = false;
    vars.finish = false;
    int segments = timer.Run.Count;
    bool il = segments == 1;
    if (!il && segments != 20) return false;
    if (current.formatCode != 0x001770B9 || current.winCode != 0x08B2C933 ||
        current.addCode != 0x1BE80201 || current.network != 0 || current.clockCs < 0 ||
        current.mapIndex > 19 || current.eventCount < 0 || current.cleared > 20)
        return false;
    if (timer.CurrentPhase == TimerPhase.Ended) return false;

    int cs = current.clockCs;
    int map = current.mapIndex;
    bool playing = current.menu == 0 && current.ended == 0;
    bool idle = timer.CurrentPhase == TimerPhase.NotRunning;
    // Do not resume a campaign in the middle after a game or ASL restart.
    if (!idle && !vars.tracking) return false;

    // A restart without a gate event still costs the last observable time.
    // Leaving Escape/options alone is not a boundary: the engine can keep ticking.
    if (cs == 0 || (old != null && cs < old.clockCs && cs <= 200 && current.ended == 0))
    {
        if (vars.active)
        {
            vars.log("aborted_estimate", (int)vars.last);
            vars.total = (long)vars.total + (int)vars.last;
            vars.active = false;
            vars.last = 0;
        }
        vars.armed = true;
    }

    if (!vars.active && vars.armed && playing && cs > 0)
    {
        vars.armed = false;
        if (idle)
        {
            if (cs > 200) return false;
            if (!il && (map != 0 || current.cleared != 0)) return false;
            if (il)
            {
                string expected = (map/5+1).ToString() + "-" + (map%5+1).ToString() + " ";
                if (!timer.Run[0].Name.StartsWith(expected, StringComparison.Ordinal)) return false;
            }
            vars.begin = true;
            vars.total = 0L;
            vars.tracking = true;
        }
        else if (il) return true; // Reset manually after an IL loss.
        vars.stage = map;
        vars.active = true;
        vars.last = cs;
        vars.checkedCount = 0;
        vars.log(vars.begin ? "start" : "attempt", cs);
    }
    if (!vars.active) return true;

    // Read new entries, including a win followed by another event between polls.
    // The game can already point at the NEXT map by the time the win appears.
    int count = current.eventCount;
    // On the end transition re-read the tail once. A poll can see a new
    // count before the event payload has been completely written.
    if (count < (int)vars.checkedCount) vars.checkedCount = 0;
    if (current.ended != 0 && old != null && old.ended == 0)
        vars.checkedCount = Math.Max(0, (int)vars.checkedCount - 3);
    for (int i = (int)vars.checkedCount; i < count; ++i)
    {
        byte[] entry = new DeepPointer(0x3A6D24, i*8).DerefBytes(game, 8);
        if (entry == null || entry.Length != 8) break;
        if (entry[1] == 8)
        {
            int stamp = BitConverter.ToInt32(entry, 4);
            if (stamp <= 0 || stamp > cs + 100) break;
            bool won = entry[0] == 0;
            bool advance = won && (il || timer.CurrentSplitIndex == (int)vars.stage);
            vars.log(advance ? "win" : (won ? "repeat_win" : "loss"),stamp);
            vars.total = (long)vars.total + stamp;
            vars.last = 0;
            vars.active = false;
            vars.finish = advance;
            break;
        }
        vars.checkedCount = i+1;
    }
    if (vars.active && cs > (int)vars.last) vars.last = cs;
}

start
{
    return vars.begin;
}

isLoading
{
    return true;
}

gameTime
{
    return TimeSpan.FromTicks(((long)vars.total + (int)vars.last) * 100000L);
}

split
{
    return vars.finish;
}
