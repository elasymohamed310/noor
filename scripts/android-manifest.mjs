// Adds Android permissions to the generated AndroidManifest.xml (the android/
// folder is created by `cap add android` in CI and is not versioned, TECH-10).
// Idempotent: a permission that is already declared is not added twice.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LOCATION_PERMISSIONS = [
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
];

/** Notifications and exact alarms, so the adhan can fire with the app closed (Android 13+ / 12+). */
export const NOTIFICATION_PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE',
];

export function addPermissions(xml, permissions) {
  let out = xml;
  const added = [];
  for (const name of permissions) {
    const declared = new RegExp(`<uses-permission[^>]*android:name="${name.replace(/\./g, '\\.')}"`).test(out);
    if (declared) continue;
    const tag = `    <uses-permission android:name="${name}" />\n`;
    const closing = out.lastIndexOf('</manifest>');
    if (closing === -1) throw new Error('AndroidManifest.xml has no </manifest>');
    out = out.slice(0, closing) + tag + out.slice(closing);
    added.push(name);
  }
  return { xml: out, added };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = process.argv[2] ?? 'android/app/src/main/AndroidManifest.xml';
  const { xml, added } = addPermissions(readFileSync(file, 'utf8'), [...LOCATION_PERMISSIONS, ...NOTIFICATION_PERMISSIONS]);
  writeFileSync(file, xml);
  console.log(added.length ? `Added: ${added.join(', ')}` : 'Location permissions already declared');
}

/**
 * Turns Android auto backup off (or on). Noor keeps everything on the device on
 * purpose, and the app ships its own export/import, so a silent cloud copy of
 * settings and khatma progress is not wanted.
 */
export function setAllowBackup(xml, allow) {
  const value = allow ? 'true' : 'false';
  if (/android:allowBackup="[^"]*"/.test(xml)) {
    const next = xml.replace(/android:allowBackup="[^"]*"/, `android:allowBackup="${value}"`);
    return { xml: next, changed: next !== xml };
  }
  if (!xml.includes('<application')) throw new Error('manifest has no <application> element');
  const next = xml.replace('<application', `<application\n        android:allowBackup="${value}"`);
  return { xml: next, changed: true };
}
