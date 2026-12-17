package com.mappedastrology.app.widgets;

import android.content.Context;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/**
 * Receives the widget snapshot from the app (src/lib/widgets/syncWidgets.ts),
 * keeps it on the phone and redraws the widgets. The snapshot holds no sign-in
 * or token, only the sky, the day's reading and the journal streak.
 */
@CapacitorPlugin(name = "MappedWidgets")
public class MappedWidgetsPlugin extends Plugin {
    private static final int MAX_LENGTH = 200_000;

    @PluginMethod
    public void save(PluginCall call) {
        String json = call.getString("json");
        if (json == null || json.isEmpty() || json.length() > MAX_LENGTH) {
            call.reject("Widget data missing or too large");
            return;
        }
        try {
            new JSONObject(json); // only keep data that parses
        } catch (Exception e) {
            call.reject("Widget data is not valid JSON");
            return;
        }
        Context context = getContext();
        context.getSharedPreferences(WidgetSnapshot.PREFS, Context.MODE_PRIVATE)
                .edit().putString(WidgetSnapshot.KEY, json).apply();
        MappedWidgetProvider.updateAll(context);
        call.resolve(new JSObject());
    }
}
