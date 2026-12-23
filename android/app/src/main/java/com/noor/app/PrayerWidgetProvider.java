package com.noor.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;

/**
 * The home-screen prayer widget: the next prayer, its time and a countdown.
 *
 * The prayer times are computed by the web layer (adhan, the same calculation
 * the app uses) and cached here as epoch milliseconds for the coming week. The
 * widget picks the next one, draws it, and sets one alarm for the moment that
 * prayer arrives so it rolls over on its own. The countdown itself is an
 * android.widget.Chronometer, which the system animates without waking the app,
 * so nothing has to run in the background and nothing needs a network.
 *
 * When the cached week runs out (the app was not opened for a week) the widget
 * says to open the app instead of showing a wrong time.
 */
public class PrayerWidgetProvider extends AppWidgetProvider {

    public static final String PREFS = "noor_widget";
    public static final String KEY_PRAYERS = "prayers";
    public static final String KEY_SAVED_AT = "savedAt";
    public static final String ACTION_REFRESH = "com.noor.app.WIDGET_REFRESH";
    private static final int ALARM_REQUEST = 7101;

    private static final String[] ARABIC_DIGITS = { "٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩" };

    private static final class Prayer {

        final String label;
        final long at;

        Prayer(String label, long at) {
            this.label = label;
            this.at = at;
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        renderAll(context);
    }

    @Override
    public void onEnabled(Context context) {
        renderAll(context);
    }

    @Override
    public void onDisabled(Context context) {
        cancelRefresh(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_REFRESH.equals(action)
            || Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            renderAll(context);
        }
    }

    /** Redraws every widget instance and schedules the next roll-over. */
    public static void renderAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, PrayerWidgetProvider.class));
        if (ids.length == 0) {
            cancelRefresh(context);
            return;
        }
        Prayer next = nextPrayer(context, System.currentTimeMillis());
        for (int id : ids) {
            manager.updateAppWidget(id, buildViews(context, next));
        }
        if (next == null) cancelRefresh(context);
        else scheduleRefresh(context, next.at);
    }

    private static RemoteViews buildViews(Context context, Prayer next) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.noor_prayer_widget);
        if (next == null) {
            views.setTextViewText(R.id.widget_label, "الصلاة الجاية");
            views.setTextViewText(R.id.widget_name, "افتح نور");
            views.setTextViewText(R.id.widget_time, "لتحديث المواقيت");
            views.setViewVisibility(R.id.widget_countdown, View.GONE);
            views.setViewVisibility(R.id.widget_countdown_label, View.GONE);
        } else {
            long remaining = Math.max(0, next.at - System.currentTimeMillis());
            views.setTextViewText(R.id.widget_label, "الصلاة الجاية");
            views.setTextViewText(R.id.widget_name, next.label);
            views.setTextViewText(R.id.widget_time, clock(next.at));
            views.setViewVisibility(R.id.widget_countdown, View.VISIBLE);
            views.setViewVisibility(R.id.widget_countdown_label, View.VISIBLE);
            views.setTextViewText(R.id.widget_countdown_label, "باقي");
            views.setChronometer(R.id.widget_countdown, SystemClock.elapsedRealtime() + remaining, "%s", true);
            views.setChronometerCountDown(R.id.widget_countdown, true);
        }
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pending = PendingIntent.getActivity(context, 0, launch, flags);
            views.setOnClickPendingIntent(R.id.widget_root, pending);
        }
        return views;
    }

    /** Reads the cached schedule and returns the first prayer still ahead of `now`. */
    static Prayer nextPrayer(Context context, long now) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_PRAYERS, null);
        if (raw == null) return null;
        try {
            JSONArray array = new JSONArray(raw);
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.getJSONObject(i);
                long at = item.optLong("t", 0L);
                if (at > now) {
                    String label = item.optString("l", "");
                    if (label.isEmpty()) continue;
                    return new Prayer(label, at);
                }
            }
        } catch (Exception ignored) {
            return null;
        }
        return null;
    }

    private static void scheduleRefresh(Context context, long at) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        PendingIntent pending = refreshIntent(context);
        long when = at + 1000L;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarms.canScheduleExactAlarms()) {
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
            } else {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
            }
        } catch (SecurityException denied) {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
        }
    }

    private static void cancelRefresh(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms != null) alarms.cancel(refreshIntent(context));
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, PrayerWidgetProvider.class).setAction(ACTION_REFRESH);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(context, ALARM_REQUEST, intent, flags);
    }

    private static String clock(long at) {
        Calendar calendar = Calendar.getInstance();
        calendar.setTimeInMillis(at);
        return arabicDigits(
            String.format(
                Locale.US,
                "%02d:%02d",
                calendar.get(Calendar.HOUR_OF_DAY),
                calendar.get(Calendar.MINUTE)
            )
        );
    }

    private static String arabicDigits(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c >= '0' && c <= '9') out.append(ARABIC_DIGITS[c - '0']);
            else out.append(c);
        }
        return out.toString();
    }
}
