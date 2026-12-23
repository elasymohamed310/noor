import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../../android/app/src/main');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('prayer widget native wiring', () => {
  const manifest = read('AndroidManifest.xml');

  it('registers the widget receiver with its metadata and the boot refresh', () => {
    expect(manifest).toContain('android:name=".PrayerWidgetProvider"');
    expect(manifest).toContain('android.appwidget.action.APPWIDGET_UPDATE');
    expect(manifest).toContain('android.appwidget.provider');
    expect(manifest).toContain('android.intent.action.BOOT_COMPLETED');
    expect(manifest).toContain('android.permission.RECEIVE_BOOT_COMPLETED');
  });

  it('ships a layout, a provider info file and a background', () => {
    const layout = read('res/layout/noor_prayer_widget.xml');
    expect(layout).toContain('@+id/widget_name');
    expect(layout).toContain('@+id/widget_time');
    expect(layout).toContain('Chronometer');
    expect(layout).toContain('android:layoutDirection="rtl"');
    const info = read('res/xml/noor_prayer_widget_info.xml');
    expect(info).toContain('@layout/noor_prayer_widget');
    expect(info).toContain('android:minWidth');
    expect(read('res/drawable/widget_bg.xml')).toContain('<corners');
  });

  it('registers the plugin before the bridge starts', () => {
    const activity = read('java/com/noor/app/MainActivity.java');
    expect(activity).toContain('registerPlugin(NoorWidgetPlugin.class)');
    expect(activity.indexOf('registerPlugin')).toBeLessThan(activity.indexOf('super.onCreate'));
  });

  it('keeps the widget offline: no network calls in the native sources', () => {
    for (const file of ['java/com/noor/app/PrayerWidgetProvider.java', 'java/com/noor/app/NoorWidgetPlugin.java']) {
      const source = read(file);
      expect(source).not.toMatch(/HttpURLConnection|OkHttp|java\.net\.URL/);
      expect(source).not.toContain('INTERNET');
    }
  });
});
