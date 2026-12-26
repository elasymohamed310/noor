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

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

/**
 * The 4x2 widget: today's five prayers in one card, the next one highlighted
 * with its countdown and the rest dimmed.
 *
 * It reads the same week of locally computed prayer times the small widget uses
 * (the NoorWidget plugin writes them) and follows the same rule: when the cache
 * has run out it says to open Noor instead of showing a wrong time.
 */
public class PrayerLargeWidgetProvider extends AppWidgetProvider {

    private static final int ALARM_REQUEST = 7201;

    private static final int[] ROW_IDS = {
        R.id.widget_row_1, R.id.widget_row_2, R.id.widget_row_3, R.id.widget_row_4, R.id.widget_row_5
    };
    private static final int[] NAME_IDS = {
        R.id.widget_name_1, R.id.widget_name_2, R.id.widget_name_3, R.id.widget_name_4, R.id.widget_name_5
    };
    private static final int[] TIME_IDS = {
        R.id.widget_time_1, R.id.widget_time_2, R.id.widget_time_3, R.id.widget_time_4, R.id.widget_time_5
    };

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
        if (PrayerWidgetProvider.ACTION_REFRESH.equals(action)
            || Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            renderAll(context);
        }
    }

    public static void renderAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, PrayerLargeWidgetProvider.class));
        if (ids.length == 0) {
            cancelRefresh(context);
            return;
        }
        for (int id : ids) manager.updateAppWidget(id, buildViews(context));
        long next = nextPrayerTime(context, System.currentTimeMillis());
        if (next > 0) scheduleRefresh(context, next);
        else cancelRefresh(context);
    }

    private static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.noor_prayer_widget_large);
        List<Long> times = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        boolean ok = readToday(context, times, labels);

        if (!ok) {
            views.setTextViewText(R.id.widget_large_header, "\u0627\u0641\u062a\u062d \u0646\u0648\u0631");
            views.setTextViewText(R.id.widget_large_sub, "\u0644\u062a\u062d\u062f\u064a\u062b \u0627\u0644\u0645\u0648\u0627\u0642\u064a\u062a");
            views.setViewVisibility(R.id.widget_large_countdown, View.GONE);
            for (int id : ROW_IDS) views.setViewVisibility(id, View.GONE);
            return withClick(context, views);
        }

        long now = System.currentTimeMillis();
        int nextIndex = -1;
        for (int i = 0; i < times.size(); i++) {
            if (times.get(i) > now) {
                nextIndex = i;
                break;
            }
        }
        views.setTextViewText(R.id.widget_large_header, "\u0627\u0644\u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0627\u064a\u0629");
        views.setViewVisibility(R.id.widget_large_countdown, View.VISIBLE);
        if (nextIndex >= 0) {
            views.setTextViewText(R.id.widget_large_sub, labels.get(nextIndex));
            long remaining = Math.max(0, times.get(nextIndex) - now);
            views.setChronometer(R.id.widget_large_countdown, SystemClock.elapsedRealtime() + remaining, "%s", true);
            views.setChronometerCountDown(R.id.widget_large_countdown, true);
        } else {
            views.setTextViewText(R.id.widget_large_sub, "\u062e\u0644\u0635\u062a \u0635\u0644\u0648\u0627\u062a \u0627\u0644\u0646\u0647\u0627\u0631\u062f\u0647");
            views.setViewVisibility(R.id.widget_large_countdown, View.GONE);
        }

        for (int i = 0; i < ROW_IDS.length; i++) {
            if (i >= times.size()) {
                views.setViewVisibility(ROW_IDS[i], View.GONE);
                continue;
            }
            views.setViewVisibility(ROW_IDS[i], View.VISIBLE);
            views.setTextViewText(NAME_IDS[i], labels.get(i));
            views.setTextViewText(TIME_IDS[i], PrayerWidgetProvider.clock(times.get(i)));
            boolean isNext = i == nextIndex;
            views.setInt(ROW_IDS[i], "setBackgroundResource",
                isNext ? R.drawable.widget_row_next : android.R.color.transparent);
        }
        return withClick(context, views);
    }

    /** Today's five prayers from the shared cache; false when there is nothing usable. */
    private static boolean readToday(Context context, List<Long> times, List<String> labels) {
        SharedPreferences prefs = context.getSharedPreferences(PrayerWidgetProvider.PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString(PrayerWidgetProvider.KEY_PRAYERS, null);
        if (raw == null) return false;
        Calendar today = Calendar.getInstance();
        try {
            JSONArray array = new JSONArray(raw);
            for (int i = 0; i < array.length(); i++) {
                JSONObject item = array.getJSONObject(i);
                long at = item.optLong("t", 0L);
                String label = item.optString("l", "");
                if (at <= 0L || label.isEmpty()) continue;
                Calendar c = Calendar.getInstance();
                c.setTimeInMillis(at);
                if (c.get(Calendar.YEAR) != today.get(Calendar.YEAR)
                    || c.get(Calendar.DAY_OF_YEAR) != today.get(Calendar.DAY_OF_YEAR)) continue;
                times.add(at);
                labels.add(label);
                if (times.size() == 5) break;
            }
        } catch (Exception ignored) {
            return false;
        }
        return times.size() == 5;
    }

    private static long nextPrayerTime(Context context, long now) {
        List<Long> times = new ArrayList<>();
        List<String> labels = new ArrayList<>();
        if (!readToday(context, times, labels)) return 0L;
        for (Long t : times) if (t > now) return t;
        return 0L;
    }

    private static RemoteViews withClick(Context context, RemoteViews views) {
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
            views.setOnClickPendingIntent(R.id.widget_large_root, PendingIntent.getActivity(context, 0, launch, flags));
        }
        return views;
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
        Intent intent = new Intent(context, PrayerLargeWidgetProvider.class).setAction(PrayerWidgetProvider.ACTION_REFRESH);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(context, ALARM_REQUEST, intent, flags);
    }
}
