# Football Possession Tracker — Stage 6 (v1.6.0)

Mobile-first, offline-first PWA. This is the sixth development checkpoint after the tested counter POC (v1.0.1) and accepted Stages 1–5 (v1.1.0–v1.5.0), ready for device acceptance and real-world testing.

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
- Optional notes, completed possession history, and derived efficiency.
- Existing schema and storage key are unchanged. Stage 1 games and saved teams remain accessible.
- The app status and update controls are collapsible, and automatically expanded on Settings or when an update becomes available.

## Stage 3
- All 11 regulation possession outcomes: offensive TD (Run/Pass), made/missed FG, punt, interception and fumble lost (explicit defensive-TD choice), turnover on downs, conceded safety, kneel, end of half, end of game.
- TDs/defensive TDs include one-/two-point attempts and Good/Bad/Not Attempted results. Not Attempted disables attempt selection and records null attempt type. Defaults honor stored PAT settings.
- Actual score and offensive efficiency are tracked independently. Each normal completed possession contributes seven possible offensive points; kneels are excluded. Defensive scores and conceded safeties never subtract offensive points. Unfinished possessions never count. A TD with good two-point try earns 8/7.
- Scoring quarter is stored separately, defaulting to the starting quarter, and is selectable when ending a scoring possession. Stage 4 adds an automatic confirmation prompt when the next possession starts in a newer regulation quarter and the previous scoring quarter was not explicitly confirmed.
- Next-possession kickoff touchback defaults apply after TDs, made FGs, defensive TDs and halftime. The default possessing team remains the opponent of the previous possession, and is editable. After End of Half the next draft defaults to Q3 at the full configured clock. End of Game records the outcome but does not finalize the game.
- Existing Stage 1 and 2 records and current possessions retain the same storage schema and key.

## Stage 4
- All nine approved between-possession events, including kickoff/punt return TDs with PAT details, return fumbles, muffs, onside kicks, double turnovers and notes. Events are appended to chronological history, have a team and period, and never count towards offensive efficiency. Return TDs affect actual score.
- Edit or delete events in history without changing possession records. Deletion requires confirmation. Scores and quarter totals are derived from saved history and recalculate immediately. The acting team label changes with the event type. The next possessing team still defaults to the opponent of the last offensive possession (or away team before the first possession), and can be changed.
- New scoring possessions use a confirmation flag. On starting the next possession in a newer regulation quarter, if the prior score's quarter was not explicitly selected, a confirmation dialog defaults to the newer applicable quarter and allows the earlier quarter(s). The correction and new possession are saved together. Cancel saves neither. Existing Stage 3 scores keep their recorded scoring quarters; scoring-quarter corrections are available in possession history even when there is no next possession.
- Expandable quarter-by-quarter scoring table includes actual points from offensive and non-offensive events. Periods Q1–Q4 and all played/active overtime periods are displayed.
- College OT1 and OT2: untimed traditional possessions default to opponent 25; normal seven-point denominator. OT2 defaults to the two-point PAT attempt but does not force the selection. OT3+ shootouts default to opponent 3, use only made/missed two-point outcomes and a two-point denominator. Select OT1/OT2/OT3 or adjust with overtime plus/minus (up to OT99). The period and clock persist; overtime advancement remains manually controlled. Other rule sets retain regulation tracking only.
- The same storage key/schema preserves previous games and records. Stage 4 scoring-quarter status and non-offensive event records add fields without rewriting older records.

## Stage 5
- Edit recorded offensive possessions from history: review/change the starting details, then review/change outcome, scoring, PAT, notes and scoring quarter. The entire edit is committed together. Back/Cancel never commits a partial change. Record IDs, chronological positions, and creation/end timestamps are retained; later records and the current possession are not rewritten.
- Delete recorded possessions with confirmation. Deleting or editing a record recomputes the actual score, offensive efficiency, qualifying totals and quarter-by-quarter scoring using history. Event editing/deletion from Stage 4 remains available.
- Finalize from the between-possession state; an active unfinished possession must be ended first. Finalization screen previews scores, quarter totals and qualifying possessions. If the final scoring quarter was not explicitly confirmed, select it before finalizing. Optional finalization note and timestamp are appended to lifecycle history.
- Completed games are read-only, including historical possessions/events and scoring quarters. My Games opens a completed-game summary without activating it or changing another game's status.
- Reopen requires a non-blank reason and automatically returns the game to In Progress. Timestamped reopen/finalize events and all previous notes are preserved. Re-finalize after corrections.
- When the active game is finalized, the most recently active remaining unfinished game is automatically restored as the active game (or there is no active game if none remains). The completed summary remains visible until navigation or reload. Reopening a completed game suspends another active game and retains that game's unfinished possession.
- Existing database key/schema are unchanged. Finalization fields are additive. Game export and backup/restore are available in Stage 6.

## Stage 6
- Export Game from current and completed games; Export All Games from My Games or Settings. Choose Game Summary (one row per game) or Detailed History (one row per recorded possession/event, chronological within each game).
- Download CSV (UTF-8 with BOM, proper quotes and multiline cells) or Copy for Google Sheets (tab-separated, flattened tabs/newlines within cells to maintain one row per record). Text that begins with potential spreadsheet formula operators is prefixed with an apostrophe. If clipboard writing is unavailable, select/copy the fallback text manually and confirm.
- Summary includes game metadata, team IDs/names/snapshots, score, qualifying/earned/possible totals, efficiency %, Q1–Q4 and total overtime points, status and timestamps. Detailed export includes game and record IDs, record number/type, team, start period/time/field, outcome, scoring attribution, PAT, exclusion, notes and timestamps. A zero-denominator percentage exports as blank; numerator and denominator remain numeric. Unfinished possessions are included in full backup, not detailed history.
- Last export timestamp and content revision tracked per included game; subsequent content changes (including status changes) mark the game Modified since export. Navigation alone does not. CSV download requests are recorded when initiated, since the browser cannot report whether the user ultimately saved the file. Clipboard is marked after successful copy or explicit manual confirmation. Empty games are not marked as exported by a header-only detailed export. Backup downloads do not mark games exported. Export metadata can be recorded even for read-only completed games without changing their content.
- Settings defaults: College/Regular/15-minute quarter, 25-yard kickoff touchback, 1 Point/Good PAT, one decimal place for efficiency. Configure touchback 1–50, PAT result and attempt, efficiency precision 0–3, rule set, type and quarter length. Existing game setup and scored history are not modified by defaults.
- Settings > Backup & Restore downloads a versioned JSON snapshot of all football tracker data: current games, completed games, histories/events, saved teams, identifiers, game notes, lifecycle, export metadata, settings and active game. The POC counter is separate and not part of this database.
- Restore is a full replacement, not merge. Choose a JSON file; validate structure, team IDs/references, status/current state, history scores, settings and lifecycle before previewing its counts. Require explicit replacement acknowledgement. Cancellation/invalid file leaves current data untouched. On confirmation revalidate and perform one storage write; quota failure and stale storage reject the replacement. An explicitly confirmed valid backup can also replace corrupt storage. Files above 20 MiB are refused. Backup version and database schema are checked; unsupported formats are rejected rather than silently migrated.
- App database remains schema 1; new content revision and export metadata fields are additive and old games can load without migration. Versioned backup envelope is independent of the schema. Backups contain local private data; keep them safe.

## PWA release
The manifest installation identity, start URL, service-worker scope, icons, and manually applied update flow are retained from the POC. A release must change the HTML meta version, visible version, and SW version together. The worker refuses to prepare a release with mismatched versions. Publish matching files to the same HTTPS GitHub Pages path. Do not clear site data or uninstall the application.

## Testing
Run `node tests/model.cjs`, `node tests/possession-model.cjs`, `node tests/scoring-model.cjs` `node tests/special-model.cjs`, `node tests/management-model.cjs`, `node tests/portability-model.cjs` and `node tests/restore-write.cjs` for data-model and JS parse tests (no external dependencies).
Optional browser acceptance tests are available as `node tests/stage1.cjs`, `node tests/stage2.cjs`, `node tests/stage3.cjs` `node tests/stage4.cjs`, `node tests/stage5.cjs` and `node tests/stage6.cjs` with Node, Playwright and Chromium installed; set CHROMIUM_PATH to the browser executable as needed.

Android acceptance:
1. Apply 1.6.0; verify existing completed and unfinished games and lifecycle history.
2. Download a full backup before testing restore. Verify filename and JSON download.
3. Test game and all-game summary/detail CSV exports and clipboard pasting into a blank spreadsheet. Check column alignment, scores, IDs, history count, no unfinished record in detailed export, and no game content change.
4. Verify export timestamp and Modified since export after a content change, then re-export.
5. Change and test defaults (game type, rule set, quarter length, touchback, PAT attempt/result, percentage precision); confirm new-game/possession defaults and display.
6. Using a disposable test change, select the backed-up JSON, review counts and cancel; verify current data unchanged. Select invalid JSON and verify rejection. Confirm restore only after backup and confirmation, then verify saved games/teams/settings and active unfinished possession.
7. Repeat export and full backup/restore offline and reopen the app.

## Scope and limitations
Stage 7 is device and real-world football testing. Whole-game deletion is not included; only history record deletion is supported. College overtime periods are manually selected; the application is not a rule-enforcement engine. Non-college overtime is deferred. This build is for staged testing; full game support is not yet complete. Game setup and saved team records persist locally only; there is no cloud synchronization. Browser storage is not a substitute for backup. This version intentionally leaves the POC counter inaccessible from the tracker UI but does not remove its stored value. Whole games cannot yet be deleted.





