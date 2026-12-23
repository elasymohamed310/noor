import { describe, expect, it } from 'vitest';
import {
  addPermissions,
  LOCATION_PERMISSIONS,
  NOTIFICATION_PERMISSIONS,
  setAllowBackup,
} from '../../scripts/android-manifest.mjs';

const sample = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="x"></application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
`;

describe('android manifest patch (TECH-06)', () => {
  it('adds coarse and fine location before </manifest>', () => {
    const { xml, added } = addPermissions(sample, LOCATION_PERMISSIONS);
    expect(added).toEqual(LOCATION_PERMISSIONS);
    for (const p of LOCATION_PERMISSIONS) expect(xml).toContain(`android:name="${p}"`);
    expect(xml.trim().endsWith('</manifest>')).toBe(true);
    expect(xml).toContain('android.permission.INTERNET');
  });

  it('is idempotent', () => {
    const once = addPermissions(sample, LOCATION_PERMISSIONS).xml;
    const twice = addPermissions(once, LOCATION_PERMISSIONS);
    expect(twice.added).toEqual([]);
    expect(twice.xml).toBe(once);
  });

  it('only adds the missing one', () => {
    const withCoarse = addPermissions(sample, [LOCATION_PERMISSIONS[0]]).xml;
    expect(addPermissions(withCoarse, LOCATION_PERMISSIONS).added).toEqual([LOCATION_PERMISSIONS[1]]);
  });

  it('adds the notification, exact-alarm, boot and vibrate permissions', () => {
    const { xml, added } = addPermissions(sample, NOTIFICATION_PERMISSIONS);
    expect(added).toEqual(NOTIFICATION_PERMISSIONS);
    expect(xml).toContain('android.permission.POST_NOTIFICATIONS');
    expect(xml).toContain('android.permission.SCHEDULE_EXACT_ALARM');
    expect(addPermissions(xml, NOTIFICATION_PERMISSIONS).added).toEqual([]);
  });

  it('throws on a manifest without </manifest>', () => {
    expect(() => addPermissions('<x/>', LOCATION_PERMISSIONS)).toThrow();
  });
});

describe('allowBackup decision', () => {
  it('turns the existing flag off', () => {
    const withBackup = sample.replace('<application', '<application android:allowBackup="true"');
    const { xml, changed } = setAllowBackup(withBackup, false);
    expect(changed).toBe(true);
    expect(xml).toContain('android:allowBackup="false"');
    expect(xml).not.toContain('allowBackup="true"');
  });

  it('adds the flag when the application element has none', () => {
    const { xml } = setAllowBackup(sample, false);
    expect(xml).toContain('android:allowBackup="false"');
    expect(xml).toContain('<application');
  });

  it('is idempotent', () => {
    const once = setAllowBackup(sample, false).xml;
    expect(setAllowBackup(once, false).changed).toBe(false);
  });
});
