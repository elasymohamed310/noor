# Phase 4: location permission (TECH-06, with the TECH-10 manifest patch)

Branch: fix/phase-4-location (from fix/phase-3-notifications). Not merged, main untouched.

## Cause
The CI-generated AndroidManifest.xml had no location permission. Capacitor 8.6.3 BridgeWebChromeClient already handles the WebView geolocation prompt and asks for ACCESS_COARSE/FINE_LOCATION at runtime, but Android refuses to ask for a permission the manifest does not declare. So "use my location" most likely failed in the APK (unverified on a device).

## Change
- scripts/android-manifest.mjs: idempotent patch that adds ACCESS_COARSE_LOCATION and ACCESS_FINE_LOCATION to the generated manifest.
- android-debug.yml: new step runs it after `cap add android`.
- CityPicker.tsx: clearer Arabic messages for denied, timeout and other errors. Request stays low accuracy (enableHighAccuracy false), no background location.
- No new dependency, no app id change, no content change.

## Tests
- tsc -b: clean. vitest: all pass, including 4 new tests for the patch (add, idempotent, partial, malformed).
- Patch run twice on a sample manifest: permissions added once.
- NOT tested: the real CI build, the APK, the runtime prompt on the Redmi Note 11S.

## Risks / decisions
- Workflow file changed, so pushing needs a token with workflow scope.
- Fine location is declared because Capacitor's handler requests both; the user can grant approximate only (Android 12+). Play data-safety disclosure will be needed for location.
- Reverse geocoding sends coordinates to nominatim.openstreetmap.org (existing behaviour, privacy note for the policy).
- MIUI may need the user to allow location for the app manually.

## Device test needed
Install the APK from this branch's CI artifact, tap "use my location" in the city picker, grant the prompt, confirm city and prayer times update; then deny and confirm the message shows.
