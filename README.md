# Football Possession Tracker — Phase 1, v1.0.0

This is the counter-only PWA. No football data, external services, accounts or build dependencies.

## Files
- index.html — complete app, including styles and JavaScript
- manifest.webmanifest — installation identity, icons and standalone launch
- sw.js — offline caching and update logic
- icons/ — 192px and 512px PNG icons
- .nojekyll — optional GitHub Pages static publishing marker

## Deployment (GitHub Pages)
1. Create a new public GitHub repository named FootballPossessionTrackerL, with a README (initial commit).
2. Unzip the download. Upload the files and icons folder to the root of the repo; do not upload the zip itself. Ensure index.html is in the repository root, not inside an extra folder. Commit.
3. Settings > Pages > Build and deployment > Source: Deploy from a branch > main > /(root) > Save.
4. Wait for Pages to publish. Use its HTTPS website URL (not the GitHub source URL).
5. Open that URL directly in Google Chrome on Android. Wait for Offline cache: Ready. Use Install app if shown, or Chrome menu > Add to Home screen > Install (wording varies). Launch from the app icon and check Launch mode: Standalone.

## Acceptance test
- Open the hosted app and verify version 1.0.0 and Offline cache: Ready.
- Install it and launch from its home-screen icon. Verify Standalone.
- Add to 5, subtract to 4, reset and cancel. Counter should remain 4.
- Close the app completely, launch again and verify 4.
- Turn on airplane mode (also disable Wi-Fi if still active), close and relaunch.
- Add twice to 6, close and relaunch offline; verify 6.
- Restore connectivity.
- When the next release is provided, publish it to the same repository/path. Press Check for update, wait for Apply update, then press it. Verify new version and value 6. Test offline again.
- Verify reset Confirm returns counter to zero.

## Update notes
Keep the HTTPS origin, folder path, manifest ID, and local storage key stable. A future release changes the version in the index.html meta tag, visible version label, and sw.js VERSION. Publish both in the same commit. The worker caches a consistent version before allowing activation. GitHub Pages/CDN propagation may delay availability. If no update is found after publishing, retry later while online. Avoid clearing site data or deleting the app as part of the test.

## Limitations
Local storage is per browser profile/origin/path and is not cloud backup or cross-device sync. Browser data removal, device storage pressure, or a browser/profile change may remove access to the data. Home-screen installation behavior depends on the browser. A local file opened directly cannot exercise the PWA installation/service-worker features. Negative counter values are intentionally allowed. Source code is public on free GitHub Pages, but counter values are not transmitted to the host.
