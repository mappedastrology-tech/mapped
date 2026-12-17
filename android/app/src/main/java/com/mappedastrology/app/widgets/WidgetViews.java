package com.mappedastrology.app.widgets;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import com.mappedastrology.app.MainActivity;
import com.mappedastrology.app.R;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Fills in the widget layouts. Same wording and order as the iPhone widgets. */
final class WidgetViews {
    private WidgetViews() {}

    /** What the "your day" part says: the reading when today's is saved, else what the moon means today. */
    static final class DayWords {
        String accent;
        String headline;
        final List<String[]> rows = new ArrayList<>();

        DayWords(WidgetSnapshot s) {
            WidgetSnapshot.Personal p = s.personal();
            WidgetSnapshot.Day t = s.today();
            if (p != null) {
                accent = "your " + WidgetSnapshot.weekday(WidgetSnapshot.dayKey(s.now()), false);
                headline = p.headline;
                if (!p.doLine.isEmpty()) rows.add(new String[] {"do", p.doLine});
                if (!p.avoidLine.isEmpty()) rows.add(new String[] {"avoid", p.avoidLine});
            } else if (t != null) {
                accent = "the moon today";
                headline = t.moonSignLine;
                for (int i = 0; i < Math.min(2, t.goodFor.size()); i++) {
                    rows.add(new String[] {i == 0 ? "good for" : "and", t.goodFor.get(i)});
                }
            } else {
                accent = "mapped";
                headline = "Open Mapped to set up your widget.";
            }
        }
    }

    static int moonRes(String phase) {
        if (phase == null) return R.drawable.moon_first_quarter;
        switch (phase) {
            case "new": return R.drawable.moon_new;
            case "waxing-crescent": return R.drawable.moon_waxing_crescent;
            case "first-quarter": return R.drawable.moon_first_quarter;
            case "waxing-gibbous": return R.drawable.moon_waxing_gibbous;
            case "full": return R.drawable.moon_full;
            case "waning-gibbous": return R.drawable.moon_waning_gibbous;
            case "last-quarter": return R.drawable.moon_last_quarter;
            case "waning-crescent": return R.drawable.moon_waning_crescent;
            default: return R.drawable.moon_first_quarter;
        }
    }

    static int signRes(String sign) {
        if (sign == null) return R.drawable.sign_aries;
        switch (sign) {
            case "Taurus": return R.drawable.sign_taurus;
            case "Gemini": return R.drawable.sign_gemini;
            case "Cancer": return R.drawable.sign_cancer;
            case "Leo": return R.drawable.sign_leo;
            case "Virgo": return R.drawable.sign_virgo;
            case "Libra": return R.drawable.sign_libra;
            case "Scorpio": return R.drawable.sign_scorpio;
            case "Sagittarius": return R.drawable.sign_sagittarius;
            case "Capricorn": return R.drawable.sign_capricorn;
            case "Aquarius": return R.drawable.sign_aquarius;
            case "Pisces": return R.drawable.sign_pisces;
            default: return R.drawable.sign_aries;
        }
    }

    private static final int[] ROW = {R.id.row0, R.id.row1};
    private static final int[] ROW_LABEL = {R.id.row0_label, R.id.row1_label};
    private static final int[] ROW_TEXT = {R.id.row0_text, R.id.row1_text};
    private static final int[] WEEK_D = {R.id.week_d0, R.id.week_d1, R.id.week_d2, R.id.week_d3, R.id.week_d4, R.id.week_d5, R.id.week_d6};
    private static final int[] WEEK_M = {R.id.week_m0, R.id.week_m1, R.id.week_m2, R.id.week_m3, R.id.week_m4, R.id.week_m5, R.id.week_m6};
    private static final int[] WEEK_W = {R.id.week_w0, R.id.week_w1, R.id.week_w2, R.id.week_w3, R.id.week_w4, R.id.week_w5, R.id.week_w6};

    private static void rows(RemoteViews v, DayWords w) {
        for (int i = 0; i < 2; i++) {
            if (i < w.rows.size()) {
                v.setViewVisibility(ROW[i], View.VISIBLE);
                v.setTextViewText(ROW_LABEL[i], w.rows.get(i)[0]);
                v.setTextViewText(ROW_TEXT[i], w.rows.get(i)[1]);
            } else {
                v.setViewVisibility(ROW[i], View.GONE);
            }
        }
    }

    private static void week(Context c, RemoteViews v, WidgetSnapshot s) {
        List<WidgetSnapshot.Day> days = s.week();
        int gold = c.getResources().getColor(R.color.widget_gold, c.getTheme());
        int fg = c.getResources().getColor(R.color.widget_fg, c.getTheme());
        for (int i = 0; i < 7; i++) {
            if (i < days.size()) {
                WidgetSnapshot.Day d = days.get(i);
                v.setTextViewText(WEEK_D[i], WidgetSnapshot.weekday(d.date, true));
                v.setImageViewResource(WEEK_M[i], moonRes(d.phase));
                v.setContentDescription(WEEK_M[i], d.phaseName);
                v.setTextViewText(WEEK_W[i], d.word);
                v.setTextColor(WEEK_W[i], i == 0 ? gold : fg);
            } else {
                v.setTextViewText(WEEK_D[i], "");
                v.setTextViewText(WEEK_W[i], "");
                v.setImageViewResource(WEEK_M[i], 0);
            }
        }
    }

    private static void moon(RemoteViews v, WidgetSnapshot.Day t) {
        v.setImageViewResource(R.id.moon, moonRes(t == null ? null : t.phase));
        v.setContentDescription(R.id.moon, t == null ? "Moon" : t.phaseName);
    }

    private static void openApp(Context c, RemoteViews v) {
        Intent intent = new Intent(c, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(android.R.id.background, pi);
    }

    // MARK: the widgets

    static RemoteViews yourDaySmall(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_your_day_small);
        DayWords w = new DayWords(s);
        v.setTextViewText(R.id.accent, w.accent);
        v.setTextViewText(R.id.headline, w.headline);
        moon(v, s.today());
        openApp(c, v);
        return v;
    }

    static RemoteViews yourDayMedium(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_your_day_medium);
        DayWords w = new DayWords(s);
        v.setTextViewText(R.id.accent, w.accent);
        v.setTextViewText(R.id.headline, w.headline);
        rows(v, w);
        moon(v, s.today());
        openApp(c, v);
        return v;
    }

    static RemoteViews yourDayLarge(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_your_day_large);
        DayWords w = new DayWords(s);
        WidgetSnapshot.Day t = s.today();
        v.setTextViewText(R.id.accent, w.accent);
        v.setTextViewText(R.id.headline, w.headline);
        rows(v, w);
        moon(v, t);
        if (t != null) {
            v.setViewVisibility(R.id.moon_card, View.VISIBLE);
            v.setImageViewResource(R.id.card_sign, signRes(t.moonSign));
            v.setTextViewText(R.id.card_title, "Moon in " + t.moonSign);
            v.setTextViewText(R.id.card_line, t.moonSignLine);
        } else {
            v.setViewVisibility(R.id.moon_card, View.GONE);
        }
        openApp(c, v);
        return v;
    }

    static RemoteViews moonLeads(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_moon_leads);
        DayWords w = new DayWords(s);
        WidgetSnapshot.Day t = s.today();
        moon(v, t);
        v.setTextViewText(R.id.accent, t == null ? "" : t.phaseName.toLowerCase(Locale.getDefault()) + " in " + t.moonSign);
        v.setTextViewText(R.id.headline, w.headline);
        rows(v, w);
        v.setViewVisibility(R.id.rows_card, w.rows.isEmpty() ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.rows_hair, w.rows.size() > 1 ? View.VISIBLE : View.GONE);
        openApp(c, v);
        return v;
    }

    static RemoteViews todaysMoon(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_todays_moon);
        WidgetSnapshot.Day t = s.today();
        moon(v, t);
        v.setTextViewText(R.id.phase_name, t == null ? "The moon" : t.phaseName);
        v.setTextViewText(R.id.phase_line, t == null ? "Open Mapped to set up your widget."
                : t.phaseLine.toLowerCase(Locale.getDefault()).replace(".", ""));
        openApp(c, v);
        return v;
    }

    static RemoteViews moonWeek(Context c, WidgetSnapshot s) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_moon_week);
        week(c, v, s);
        WidgetSnapshot.MoonEvent e = s.nextMoonEvent();
        if (e != null) {
            boolean full = "full".equals(e.kind);
            v.setTextViewText(R.id.next_event, (full ? "Full" : "New") + " moon "
                    + WidgetSnapshot.weekday(WidgetSnapshot.dayKey(e.at), false));
            v.setTextViewText(R.id.event_line, full
                    ? "The full moon in " + e.sign + " is a good night to let go of something heavy."
                    : "The new moon in " + e.sign + " is a good night to set one intention.");
        } else {
            v.setTextViewText(R.id.next_event, "");
            v.setTextViewText(R.id.event_line, s.hasData() ? "" : "Open Mapped to set up your widget.");
        }
        openApp(c, v);
        return v;
    }
}
