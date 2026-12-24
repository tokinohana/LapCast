# Agent instructions

LapCast decides whether conditions suit a run. It is built in two phases: a webapp first, then an Android widget in Kotlin that copies the webapp's rules and design.

Read `SPEC.md` for what, `RULES.md` for verdicts, `ARCHITECTURE.md` for how, `PLAN.md` for the current task.

## Work loop
1. Do one task from `PLAN.md`. Nothing extra.
2. Edit, run `make check`, repeat until it passes.
3. After three failed attempts at the same problem, write `BLOCKED.md` with what you tried, then stop.
4. Add one line to `PROGRESS.md`.

## Phase order
- Do not start any Android task (A0 onwards) until the user has confirmed the phase gate in `PLAN.md`.
- During the web phase, do not create Kotlin, Gradle or Android files.
- During the Android phase, do not invent design. If something must look different, change it in the webapp and `design/` first, then copy it across.

## Never
- Edit tests, `test-vectors.json` or `RULES.md` to make a check pass. Add cases only in a task that says so.
- Show GO when data is missing, expired, or has no valid station.
- Use `us_aqi` for hourly decisions.
- Put decision logic outside the core (`web/src/core/`, later `:core`).
- Use the DOM, network, storage or system clock inside the core. On Android, no Android imports there either.
- Hard-code a colour, size or verdict word. They come from `design/tokens.json`.
- Edit a generated file by hand.
- Load third-party scripts, fonts or analytics in the webapp.
- Add a dependency or permission without asking.
- Commit or log a token, full request URL, or real coordinates.

## Style
- Small pure functions and immutable data.
- Names over comments. Comment only on why.
- Null means missing data. Handle it explicitly: no `!!` in Kotlin, and no `value || 0` in JavaScript.
- Use the same function names in JavaScript and Kotlin, so the two cores can be compared side by side.
