# Football Possession Tracker — Stage 3 (v1.3.0)

Mobile-first, offline-first PWA. This is the third development checkpoint after the tested counter POC (v1.0.1), accepted Stage 1 (v1.1.0) and accepted Stage 2 (v1.2.0), not the complete tracker.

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
- Optional notes, read-only completed possession history, and derived efficiency.
- Existing schema and storage key are unchanged. Stage 1 games and saved teams remain accessible.
- The app status and update controls are collapsible, and automatically expanded on Settings or when an update becomes available.

## Stage 3
- All 11 regulation possession outcomes: offensive TD (Run/Pass), made/missed FG, punt, interception and fumble lost (explicit defensive-TD choice), turnover on downs, conceded safety, kneel, end of half, end of game.
- TDs/defensive TDs include one-/two-point attempts and Good/Bad/Not Attempted results. Not Attempted disables attempt selection and records null attempt type. Defaults honor stored PAT settings.
- Actual score and offensive efficiency are tracked independently. Each normal completed possession contributes seven possible offensive points; kneels are excluded. Defensive scores and conceded safeties never subtract offensive points. Unfinished possessions never count. A TD with good two-point try earns 8/7.
- Scoring quarter is stored separately, defaulting to the starting quarter, and is selectable when ending a scoring possession. The automatic prompt when the next possession changes quarter is deferred to Stage 4.
- Next-possession kickoff touchback defaults apply after TDs, made FGs, defensive TDs and halftime. The default possessing team remains the opponent of the previous possession, and is editable. After End of Half the next draft defaults to Q3 at the full configured clock. End of Game records the outcome but does not finalize the game.
- Existing Stage 1 and 2 records and current possessions retain the same storage schema and key.

## PWA release
The manifest installation identity, start URL, service-worker scope, icons, and manually applied update flow are retained from the POC. A release must change the HTML meta version, visible version, and SW version together. The worker refuses to prepare a release with mismatched versions. Publish matching files to the same HTTPS GitHub Pages path. Do not clear site data or uninstall the application.

## Testing
Run `node tests/model.cjs`, `node tests/possession-model.cjs` and `node tests/scoring-model.cjs` for data-model and JS parse tests (no external dependencies).
Optional browser acceptance tests are available as `node tests/stage1.cjs`, `node tests/stage2.cjs` and `node tests/stage3.cjs` with Node, Playwright and Chromium installed; set CHROMIUM_PATH to the browser executable as needed.

Android acceptance:
1. Apply version 1.3.0 on the existing app; verify Test Bowl's current possession and prior Punt/Kneel history are intact.
2. Finish the current possession with an offensive touchdown, verify Run/Pass choice and default 1 Point / Good PAT. Confirm score and 7-point offensive contribution.
3. Test a TD with successful 2-point conversion, failed PAT, and unattempted PAT. Verify actual score and efficiency contributions (8/7, 6/7, 6/7).
4. Test made and missed FGs, ordinary turnovers, a defensive return touchdown, conceded safety, end of half/game and kneel. Confirm points and efficiency go to the correct teams, without subtracting defensive points.
5. Select a scoring quarter different from the starting quarter and verify both are available in history.
6. Check history details, cancellation, persistence across app closures and offline scoring.

## Scope and limitations
Stage 4 adds overtime, automatic quarter-scoring prompts and between-possession events. History editing, finalization, exports and backup/restore remain later checkpoints. This build is for staged testing; full game support is not yet complete. Game setup and saved team records persist locally only; there is no cloud synchronization. Browser storage is not a substitute for backup. This version intentionally leaves the POC counter inaccessible from the tracker UI but does not remove its stored value. Test games cannot yet be deleted.


