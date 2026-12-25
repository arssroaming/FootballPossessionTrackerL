# Football Possession Tracker — Stage 2 (v1.2.0)

Mobile-first, offline-first PWA. This is the second development checkpoint after the tested counter POC (v1.0.1) and accepted Stage 1 (v1.1.0), not the complete tracker.

## Stage 1
- New game setup with configurable rule set, game type, quarter length, date, neutral site, two team snapshots and distinct one-letter field identifiers.
- Saved teams with offline case-insensitive substring/abbreviation lookup and recent-first ordering. Selecting a saved team allows per-game overrides without changing the saved team. The Teams section can add and edit master records.
- Multiple games, automatic switching between In Progress and Suspended, and reopening the most recently active game after app relaunch.
- Versioned local storage database with stable UUIDs, status, phase, current possession, history, lifecycle and export timestamp fields for subsequent stages.
- Game mutations are written as one database snapshot before replacing the in-memory state. Invalid or unsupported database versions and conflicting writes fail closed rather than overwriting existing data. The original POC counter key is not changed.

## Stage 2
- Regulation possession start and edit using independently selected possessing team and field side, yard-line tens/ones and fine adjustments, quarter and minute/second controls. The 1–9 shortcut sets the yard tens portion to zero. Midfield disables yard fine adjustments; choose a different tens preset to leave midfield.
- Default first possession follows a kickoff, with a checked touchback on the receiving team's own 25. Subsequent possessions default to the opponent of the previous possession; kickoff can be selected independently. The next entry inherits the previous start quarter/clock as an editable starting value.
- Confirm Start and Confirm End are separate persisted transactions. Editing preserves the current possession ID, and cancel does not change the saved possession. Between-possession and active-possession states survive switching/relaunching.
- A limited set of non-scoring outcomes (Punt, Turnover on Downs, Kneel), optional notes, read-only completed possession history, and derived efficiency for those outcomes. No scoring outcome can be recorded until Stage 3; therefore scores remain 0–0 in this checkpoint.
- Existing schema and storage key are unchanged. Stage 1 games and saved teams remain accessible.
- The app status and update controls are collapsible, and automatically expanded on Settings or when an update becomes available.

## PWA release
The manifest installation identity, start URL, service-worker scope, icons, and manually applied update flow are retained from the POC. A release must change the HTML meta version, visible version, and SW version together. The worker refuses to prepare a release with mismatched versions. Publish matching files to the same HTTPS GitHub Pages path. Do not clear site data or uninstall the application.

## Testing
Run `node tests/model.cjs` and `node tests/possession-model.cjs` for data-model and JS parse tests (no external dependencies).
Optional browser acceptance tests are available as `node tests/stage1.cjs` and `node tests/stage2.cjs` with Node, Playwright and Chromium installed; set CHROMIUM_PATH to the browser executable as needed.

Android acceptance:
1. Check for update on the installed app and apply 1.2.0. Check both prior test games still exist.
2. Start a possession in Test Bowl. Verify kickoff touchback N25 / Q1 / 15:00; try a different possessing team and independent field side, inside-10 position, midfield and a different quarter/clock.
3. Confirm Start; verify the field position and clock on the scoreboard. Edit an existing possession, cancel an edit, then save an edit. Verify ID and history count do not change.
4. End via Punt and add notes. Verify the between-possession state survives a reload, the history contains the record, and efficiency is 0/7 for the possessing team.
5. Start the next possession; verify the opponent is selected, then manually change to the same team. Confirm and finish with Kneel. Verify no efficiency denominator change from kneeling.
6. Verify active possession restoration after switching games and after closing/reopening offline.

## Scope and limitations
Stage 3 adds touchdowns, field goals, turnovers, PATs, scoring and full efficiency. Overtime, quarter-scoring prompts, between-possession events, history editing, finalization, exports and backup/restore remain later checkpoints. This build is for staged testing, not full game tracking. Game setup and saved team records persist locally only; there is no cloud synchronization. Browser storage is not a substitute for backup. This version intentionally leaves the POC counter inaccessible from the tracker UI but does not remove its stored value. Test games cannot yet be deleted.

