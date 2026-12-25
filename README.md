# Football Possession Tracker — Stage 1 (v1.1.0)

Mobile-first, offline-first PWA. This is the first development checkpoint after the tested counter POC (v1.0.1), not the complete tracker.

## Stage 1
- New game setup with configurable rule set, game type, quarter length, date, neutral site, two team snapshots and distinct one-letter field identifiers.
- Saved teams with offline case-insensitive substring/abbreviation lookup and recent-first ordering. Selecting a saved team allows per-game overrides without changing the saved team. The Teams section can add and edit master records.
- Multiple games, automatic switching between In Progress and Suspended, and reopening the most recently active game after app relaunch.
- Versioned local storage database with stable UUIDs, status, phase, current possession, history, lifecycle and export timestamp fields for subsequent stages.
- Game mutations are written as one database snapshot before replacing the in-memory state. Invalid or unsupported database versions and conflicting writes fail closed rather than overwriting existing data. The original POC counter key is not changed.

## PWA release
The manifest installation identity, start URL, service-worker scope, icons, and manually applied update flow are retained from the POC. A release must change the HTML meta version, visible version, and SW version together. The worker refuses to prepare a release with mismatched versions. Publish matching files to the same HTTPS GitHub Pages path. Do not clear site data or uninstall the application.

## Testing
Run `node tests/model.cjs` for data-model and JS parse tests (no external dependencies).
An optional browser acceptance test is available as `node tests/stage1.cjs` with Node, Playwright and Chromium installed; set CHROMIUM_PATH to the browser executable as needed.

Android acceptance:
1. Open the existing installed app online. Check for update, then Apply update when ready. Verify version 1.1.0 and Offline cache: Ready.
2. Create a test game with Nebraska and Northwestern. Both default to N; verify distinct identifiers are required. Change Northwestern's identifier to W and create the game.
3. Create another test game. Search for Nebraska by partial name or abbreviation; select it and change its abbreviation for this game. Verify saved Nebraska and the first game retain their original abbreviation.
4. Open My Games and switch between both games. Verify the former game is suspended and the selected one is in progress.
5. Close and reopen the application; verify the selected game resumes. Repeat in airplane mode and create or edit a saved team while offline.

## Scope and limitations
Stage 2 adds live possession entry, edits and transition controls. Scoring, efficiency, history editing, special scenarios, finalization, exports and backup/restore are later checkpoints. Game setup and saved team records persist locally only; there is no cloud synchronization. Browser storage is not a substitute for backup. This version intentionally leaves the POC counter inaccessible from the tracker UI but does not remove its stored value. Test games cannot yet be deleted.
