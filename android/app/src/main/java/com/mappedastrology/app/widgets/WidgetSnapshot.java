package com.mappedastrology.app.widgets;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

/**
 * The snapshot the app saves for the widgets (built in src/lib/widgets/widgetData.ts),
 * read back and looked at from one moment in time. Mirrors MappedEntry on iOS.
 */
public final class WidgetSnapshot {
    static final String PREFS = "mapped_widgets";
    static final String KEY = "mappedWidgetData";

    public static final class Day {
        public String date, phase, phaseName, phaseLine, moonSign, moonSignLine, word, scoreWord;
        public int lit, score;
        public List<String> goodFor = new ArrayList<>();
        public String cardName, cardLine;
    }

    public static final class Personal {
        public String date, headline, doLine, avoidLine;
    }

    public static final class MoonEvent {
        public Date at;
        public String kind, sign;
    }

    private final List<Day> days = new ArrayList<>();
    private final List<MoonEvent> events = new ArrayList<>();
    private Personal personal;
    private final Date now;
    private final boolean hasData;

    private WidgetSnapshot(Date now, boolean hasData) {
        this.now = now;
        this.hasData = hasData;
    }

    public static WidgetSnapshot load(Context context, Date now) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String json = prefs.getString(KEY, null);
        if (json == null) return new WidgetSnapshot(now, false);
        try {
            return parse(new JSONObject(json), now);
        } catch (Exception e) {
            return new WidgetSnapshot(now, false);
        }
    }

    static WidgetSnapshot parse(JSONObject o, Date now) throws Exception {
        WidgetSnapshot s = new WidgetSnapshot(now, true);
        JSONArray ds = o.getJSONArray("days");
        for (int i = 0; i < ds.length(); i++) {
            JSONObject d = ds.getJSONObject(i);
            Day day = new Day();
            day.date = d.optString("date");
            day.phase = d.optString("phase", "first-quarter");
            day.phaseName = d.optString("phaseName");
            day.phaseLine = d.optString("phaseLine");
            day.lit = d.optInt("lit");
            day.moonSign = d.optString("moonSign");
            day.moonSignLine = d.optString("moonSignLine");
            day.word = d.optString("word");
            day.score = d.optInt("score");
            day.scoreWord = d.optString("scoreWord");
            JSONArray g = d.optJSONArray("goodFor");
            if (g != null) for (int j = 0; j < g.length(); j++) day.goodFor.add(g.optString(j));
            JSONObject c = d.optJSONObject("card");
            if (c != null) {
                day.cardName = c.optString("name");
                day.cardLine = c.optString("line");
            }
            s.days.add(day);
        }
        JSONArray ev = o.optJSONArray("moonEvents");
        if (ev != null) {
            for (int i = 0; i < ev.length(); i++) {
                JSONObject e = ev.getJSONObject(i);
                Date at = parseIso(e.optString("at"));
                if (at == null) continue;
                MoonEvent m = new MoonEvent();
                m.at = at;
                m.kind = e.optString("kind");
                m.sign = e.optString("sign");
                s.events.add(m);
            }
        }
        JSONObject p = o.optJSONObject("personal");
        if (p != null) {
            Personal per = new Personal();
            per.date = p.optString("date");
            per.headline = p.optString("headline");
            per.doLine = p.optString("doLine");
            per.avoidLine = p.optString("avoidLine");
            s.personal = per;
        }
        return s;
    }

    public boolean hasData() { return hasData && !days.isEmpty(); }

    public Date now() { return now; }

    /** Today's entry, or the first one if the snapshot is older than a week. */
    public Day today() {
        if (days.isEmpty()) return null;
        String key = dayKey(now);
        for (Day d : days) if (key.equals(d.date)) return d;
        return days.get(0);
    }

    /** The days from today on, for the week strip. */
    public List<Day> week() {
        String key = dayKey(now);
        List<Day> rest = new ArrayList<>();
        for (Day d : days) if (d.date.compareTo(key) >= 0) rest.add(d);
        if (rest.isEmpty()) rest = new ArrayList<>(days);
        return rest.size() > 7 ? rest.subList(0, 7) : rest;
    }

    /** The person's reading, only on the day it was written for. */
    public Personal personal() {
        if (personal == null || !dayKey(now).equals(personal.date)) return null;
        return personal;
    }

    public MoonEvent nextMoonEvent() {
        MoonEvent best = null;
        for (MoonEvent e : events) {
            if (e.at.after(now) && (best == null || e.at.before(best.at))) best = e;
        }
        return best;
    }

    // MARK: dates

    static Date parseIso(String s) {
        if (s == null || s.isEmpty()) return null;
        String[] patterns = {"yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", "yyyy-MM-dd'T'HH:mm:ss'Z'"};
        for (String p : patterns) {
            SimpleDateFormat f = new SimpleDateFormat(p, Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            try {
                return f.parse(s);
            } catch (ParseException ignored) {
            }
        }
        return null;
    }

    public static String dayKey(Date d) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        return f.format(d);
    }

    static Date dateFromKey(String key) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            Date d = f.parse(key);
            Calendar c = Calendar.getInstance();
            c.setTime(d);
            c.set(Calendar.HOUR_OF_DAY, 12);
            return c.getTime();
        } catch (Exception e) {
            return null;
        }
    }

    /** "Mon" or "Monday" for a yyyy-MM-dd key, in the phone's language. */
    public static String weekday(String key, boolean shortName) {
        Date d = dateFromKey(key);
        if (d == null) return "";
        return new SimpleDateFormat(shortName ? "EEE" : "EEEE", Locale.getDefault()).format(d);
    }
}
