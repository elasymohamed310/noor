package com.noor.app;

import android.content.Context;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Hands the prayer schedule computed in the web layer to the home-screen widget.
 *
 * The web layer does the adhan calculation once (the same code every screen
 * uses) and passes a JSON array of {k,l,t}; this plugin only stores it and asks
 * the widget to redraw. Nothing here uses the network.
 */
@CapacitorPlugin(name = "NoorWidget")
public class NoorWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String prayers = call.getString("prayers");
        if (prayers == null) {
            call.reject("prayers is required");
            return;
        }
        Context context = getContext();
        context
            .getSharedPreferences(PrayerWidgetProvider.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(PrayerWidgetProvider.KEY_PRAYERS, prayers)
            .putLong(PrayerWidgetProvider.KEY_SAVED_AT, System.currentTimeMillis())
            .apply();
        PrayerWidgetProvider.renderAll(context);
        PrayerLargeWidgetProvider.renderAll(context);
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        Context context = getContext();
        context
            .getSharedPreferences(PrayerWidgetProvider.PREFS, Context.MODE_PRIVATE)
            .edit()
            .remove(PrayerWidgetProvider.KEY_PRAYERS)
            .remove(PrayerWidgetProvider.KEY_SAVED_AT)
            .apply();
        PrayerWidgetProvider.renderAll(context);
        PrayerLargeWidgetProvider.renderAll(context);
        call.resolve();
    }
}
