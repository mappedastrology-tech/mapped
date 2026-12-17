package com.mappedastrology.app.widgets;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.widget.RemoteViews;

import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

/**
 * Shared base for the Mapped Home Screen widgets. Each widget redraws when the app
 * saves new data, every 30 minutes (the shortest Android allows), and just after
 * midnight so the moon and the week move on to the new day.
 */
public abstract class MappedWidgetProvider extends AppWidgetProvider {

    /** Every widget class, so the app can redraw them all after a save. */
    static final Class<?>[] ALL = {
        YourDayWidget.class, MoonLeadsWidget.class, TodaysMoonWidget.class, MoonWeekWidget.class,
    };

    abstract RemoteViews build(Context context, WidgetSnapshot snapshot, Bundle options);

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        WidgetSnapshot s = WidgetSnapshot.load(context, new Date());
        for (int id : ids) manager.updateAppWidget(id, build(context, s, manager.getAppWidgetOptions(id)));
        scheduleMidnight(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        manager.updateAppWidget(id, build(context, WidgetSnapshot.load(context, new Date()), options));
    }

    /** Redraws every Mapped widget on the home screen. */
    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (Class<?> cls : ALL) {
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, cls));
            if (ids.length == 0) continue;
            Intent intent = new Intent(context, cls);
            intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            context.sendBroadcast(intent);
        }
    }

    /** An inexact alarm a minute after midnight; it needs no special permission. */
    static void scheduleMidnight(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 1);
        c.set(Calendar.SECOND, 0);
        Intent intent = new Intent(context, MidnightReceiver.class);
        PendingIntent pi = PendingIntent.getBroadcast(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.set(AlarmManager.RTC, c.getTimeInMillis(), pi);
    }

    /** Small, medium or large from the size the launcher gives the widget. */
    static int sizeClass(Bundle options) {
        if (options == null) return 0;
        int w = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 110);
        int h = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110);
        if (w >= 240 && h >= 240) return 2;
        if (w >= 240) return 1;
        return 0;
    }

    // MARK: the four widgets

    /** Your day: small, medium and large, picked by size. */
    public static class YourDayWidget extends MappedWidgetProvider {
        @Override
        RemoteViews build(Context c, WidgetSnapshot s, Bundle options) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Map<SizeF, RemoteViews> map = new HashMap<>();
                map.put(new SizeF(100f, 100f), WidgetViews.yourDaySmall(c, s));
                map.put(new SizeF(240f, 100f), WidgetViews.yourDayMedium(c, s));
                map.put(new SizeF(240f, 240f), WidgetViews.yourDayLarge(c, s));
                return new RemoteViews(map);
            }
            switch (sizeClass(options)) {
                case 2: return WidgetViews.yourDayLarge(c, s);
                case 1: return WidgetViews.yourDayMedium(c, s);
                default: return WidgetViews.yourDaySmall(c, s);
            }
        }
    }

    /** The moon leads: large. */
    public static class MoonLeadsWidget extends MappedWidgetProvider {
        @Override
        RemoteViews build(Context c, WidgetSnapshot s, Bundle options) { return WidgetViews.moonLeads(c, s); }
    }

    /** Today's moon: small. */
    public static class TodaysMoonWidget extends MappedWidgetProvider {
        @Override
        RemoteViews build(Context c, WidgetSnapshot s, Bundle options) { return WidgetViews.todaysMoon(c, s); }
    }

    /** The moon this week: medium. */
    public static class MoonWeekWidget extends MappedWidgetProvider {
        @Override
        RemoteViews build(Context c, WidgetSnapshot s, Bundle options) { return WidgetViews.moonWeek(c, s); }
    }
}
