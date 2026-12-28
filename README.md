# Football Possession Tracker — Stage 4 (v1.4.0)

Mobile-first, offline-first PWA. This is the fourth development checkpoint after the tested counter POC (v1.0.1) and accepted Stages 1–3 (v1.1.0–v1.3.0), not the complete tracker.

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

## PWA release
The manifest installation identity, start URL, service-worker scope, icons, and manually applied update flow are retained from the POC. A release must change the HTML meta version, visible version, and SW version together. The worker refuses to prepare a release with mismatched versions. Publish matching files to the same HTTPS GitHub Pages path. Do not clear site data or uninstall the application.

## Testing
Run `node tests/model.cjs`, `node tests/possession-model.cjs`, `node tests/scoring-model.cjs` and `node tests/special-model.cjs` for data-model and JS parse tests (no external dependencies).
Optional browser acceptance tests are available as `node tests/stage1.cjs`, `node tests/stage2.cjs`, `node tests/stage3.cjs` and `node tests/stage4.cjs` with Node, Playwright and Chromium installed; set CHROMIUM_PATH to the browser executable as needed.

Android acceptance:
1. Apply version 1.4.0; verify prior scores, efficiencies and histories.
2. Record a return TD with PAT, then record a non-scoring kick event. Check score and efficiency separately.
3. Edit the event, cancel and confirm a deletion, and verify counts and recalculation. Test all event types, including a double turnover followed by a same-team possession.
4. End a Q1 possession with a score leaving scoring quarter untouched, start Q2 and verify the confirmation defaults to Q2. Cancel, then confirm an alternate quarter. Verify quarter-by-quarter scoring. Correct the scoring quarter in history.
5. Start OT1: verify opponent 25, no clock/kickoff, 7-point denominator. Test OT2 TD + 2-point conversion at 8/7. Test OT3 successful/unsuccessful shootout attempts at 2/2 and 0/2, and advance to OT4.
6. Switch games and close/reopen offline with an untimed possession; verify history, score and current period remain intact.

## Scope and limitations
Stage 5 adds full offensive possession editing/deletion and game finalization/reopening. Exports and backup/restore remain later checkpoints. College overtime periods are manually selected; the application is not a rule-enforcement engine. Non-college overtime is deferred. This build is for staged testing; full game support is not yet complete. Game setup and saved team records persist locally only; there is no cloud synchronization. Browser storage is not a substitute for backup. This version intentionally leaves the POC counter inaccessible from the tracker UI but does not remove its stored value. Test games cannot yet be deleted.



