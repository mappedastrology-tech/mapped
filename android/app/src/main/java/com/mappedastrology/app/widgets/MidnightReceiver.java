package com.mappedastrology.app.widgets;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Redraws the widgets just after midnight, and when the clock or time zone changes. */
public class MidnightReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MappedWidgetProvider.updateAll(context);
        MappedWidgetProvider.scheduleMidnight(context);
    }
}
