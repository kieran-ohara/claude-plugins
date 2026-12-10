---
name: reclaim-disk-space
description: "Survey every major reclaimable cache on a development machine size-ranked, clear the ones the user approves, then work out why the biggest one grew and propose a durable fix. Handles caches whose lock is held by long-lived processes, and distinguishes a cache that regenerates itself from state that cannot be recovered. Use when asked to free up, reclaim or clean up disk space, when a disk is full or nearly full, when asked to clear a specific tool's cache (brew, uv, npm, yarn, pnpm, pip, cargo, Docker, Xcode), or when a cache keeps growing back after being cleared."
allowed-tools: Bash, AskUserQuestion
---

# Reclaim Disk Space

Running the clean command is the easy part. Two things go wrong around it.

The first is that a cache is not always inert. Tool-runner caches (`uvx`, `npx`,
`pipx run`) are the working directory of whatever was started from them, so a
cache lock can be held for the entire lifetime of every process launched out of
it — and deleting an environment out from under a running process breaks it on
its next lazy import.

The second is that a cleared cache comes back. A cache that reached tens of
gigabytes is usually not storing one big thing; it is storing the same thing
hundreds of times, because something re-resolves it on every run. Clearing it
buys weeks. Finding what refills it is the actual fix, and it is often cheaper
than it looks: the usual answer is that nothing on the machine was using it.

## Your Task

### 1. Establish the shortfall

```bash
df -h /
```

Ask what the goal is if it is not obvious — a specific build that needs room
reads differently from general tidying. Then check for snapshots before
measuring anything else:

```bash
tmutil listlocalsnapshots / 2>/dev/null | tail -5
```

On APFS, space held by a local snapshot is not released by deleting files, so
"I deleted 50G and nothing changed" is usually this. Report it rather than
thinning snapshots yourself; that is the user's call and `tmutil` needs sudo.

### 2. Survey, size-ranked

Go breadth-first before reaching for any tool's own command. The cache parents
hold everything, including the caches you would not have thought to probe:

```bash
du -sh ~/Library/Caches/* ~/.cache/* 2>/dev/null | sort -rh | head -20
```

Resist the temptation to replace this with a loop over a list of known tools
gated on `command -v`. A probe list only finds what you already suspected, and
when the lookup fails — shimmed tools under a version manager are the common
case — it skips silently and hands you an empty survey that reads exactly like
a clean machine. Measuring directories cannot fail that way. If a survey comes
back with nothing, treat that as the survey being broken, not as good news, and
check a path you know exists.

Then add the stores that live outside those two parents, checking each exists:
`~/.cargo/registry`, `~/.m2/repository`, `~/.gradle/caches`,
`~/.bun/install/cache`, `~/Library/Developer/Xcode/DerivedData`,
`~/Library/Developer/Xcode/iOS DeviceSupport`,
`~/Library/Developer/CoreSimulator`, and the tool-version manager in use
(`mise`, `asdf`, `nvm`), whose per-version installs often dwarf its cache.

Ask each tool for its own path only where you need to attribute a directory or
drive its cleaner (`brew --cache`, `uv cache dir`, `npm config get cache`,
`yarn cache dir`, `pnpm store path`, `go env GOMODCACHE`) — run those as plain
commands whose failure you can see, not inside a loop that swallows it.

For containers ask the daemon, because image layers are not a directory worth
measuring:

```bash
docker system df 2>/dev/null
```

Project-local build output (`node_modules`, `.next`, `target`, `dist`,
`.turbo`) is usually the largest single category on a developer machine, but it
belongs to repos the user is working in. Find it, size it, report the top
offenders with their last-modified date — and propose deleting only where a
repo has not been touched in months.

File **count** is worth reporting next to size. A cache holding millions of
files is holding many copies of a many-file package, which is the signature of
the regrowth problem in step 6 and tells you where to look later.

### 3. Classify by what deletion actually costs

Sort what you found into three tiers, because "cache" covers all three and the
user needs the distinction to answer:

- **Regenerates on next use.** Build output, DerivedData, compiled artefacts.
  Costs one slower build. Safe to propose freely.
- **Re-downloadable.** Package manager caches and downloaded archives. Costs
  bandwidth and time, and leaves the machine unable to install offline or roll
  back to a cached old version.
- **Not recoverable.** Docker volumes, simulator state and devices, anything
  holding data someone put there. Never include these in a sweep.

That last tier is the one that bites, and `docker system prune --volumes` is
the specific trap: it will destroy local database volumes. Offer image and
build-cache pruning separately from volume pruning, and never pass
`--volumes` as part of a general clean-up.

### 4. Confirm before deleting

Present the survey as a size-ranked table with the tier for each row, then let
the user choose. Where a tool offers a dry run, use it to show the real figure
rather than your estimate, since it accounts for what the tool refuses to
remove:

```bash
brew cleanup --prune=all -n
```

Note the difference between a tool's default clean and its full clean —
`brew cleanup` keeps recent downloads where `--prune=all` takes everything;
`uv cache prune` removes only unused entries where `uv cache clean` takes the
lot. The user asking to "clear" a cache usually means the full form, but the
difference is worth stating when the gentler one preserves something useful.

### 5. Clear, handling locks and live processes

When a clean refuses because the cache is in use, do not reach for the force
flag. Find out who holds it:

```bash
lsof "<cache-dir>/.lock" 2>/dev/null
```

Expect several holders rather than one, and expect most of them to be stale:
each editor or agent session that started a tool from this cache leaves a
process holding the lock for its whole lifetime, so a machine accumulates one
per session going back months. Check start times (`ps -o pid,etime,command`)
to tell today's from the abandoned ones.

Before killing or forcing anything, establish whether a live process is running
**out of** the cache rather than merely holding its lock:

```bash
lsof -p <pid> 2>/dev/null | grep "<cache-dir>"
```

If its environment lives inside the cache, clearing breaks it, and the
honest framing for the user is that either route costs them that tool until a
restart — forcing just delays the failure to its next import. If the
environment is elsewhere and only hardlinks into the cache, the files survive
deletion and forcing is genuinely safe.

Killing needs care in both directions. A supervisor process can ignore
`SIGTERM`, so escalate to `SIGKILL` rather than concluding it is unkillable.
And `pgrep` output captured a moment ago goes stale — re-run it to confirm the
list is empty rather than trusting a variable, or you will report a failure
that already succeeded.

Say plainly which live tooling a kill takes down, especially when another
session on the machine is using it.

### 6. Diagnose what refilled the biggest offender

Do this for the largest cache cleared, while the evidence is fresh. Three
questions, in order — the first one often ends the investigation:

**Does anything on this machine actually use it?** Find the consumers before
optimising the thing. Grep the config that launches it and the skills or
scripts that would call it. A cache can be filled entirely by a tool that is
started automatically at every session and then never invoked — in which case
the fix is to stop starting it, not to make it smaller. Be precise about the
direction of the dependency: something enabled so the user could have feature
A may be dragging in server B that nothing calls.

**What re-enters it on every run?** A runner that resolves per invocation has
no lockfile, so it re-resolves the whole dependency tree each time and unpacks
any version that moved. Check the publish cadence of the heavy transitive
dependency, not just the top-level package:

```bash
curl -s "https://pypi.org/pypi/<pkg>/json" | python3 -c "
import sys, json
d = json.load(sys.stdin)
dates = sorted(v[0]['upload_time'][:10] for v in d['releases'].values() if v)
print('releases:', len(dates), '| latest:', dates[-1])
"
```

A top-level pin does not fix this, and saying so matters — pinning
`package@1.2.3` leaves its floating dependencies free to churn, so the cache
keeps growing and the user believes it is solved. Only pinning the whole
resolved tree stops it.

**What is the durable fix?** Offer them in this order:

1. If nothing uses it, disable it. The cache then stays at zero rather than
   needing a schedule.
2. If something uses it, install it once into a persistent environment at a
   pinned version, so there is no per-run resolution.
3. Failing both, schedule a prune. This treats the symptom — say so, rather
   than presenting it as a fix.

Where the fix is a config change, check whether the file you are editing is
generated or auto-updated before editing it; a change written into a cache
directory or an auto-synced checkout is reverted the next time it refreshes.

### 7. Report

Give the figure freed per item and the total, confirmed against `df` rather
than summed from the dry runs, and state what the user gave up with it (no
offline install, no rollback, first build slower). Then the regrowth finding
and the fix you recommend, with anything still outstanding — a config change
that needs a restart to take effect, or a snapshot holding space you did not
touch.

If you edited a tracked config file, name any unrelated pending changes you
found in it and leave them alone.
