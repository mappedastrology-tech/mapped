import SwiftUI
import WidgetKit

/// Lock Screen widgets. iOS draws these in one color over the wallpaper, so
/// they use shapes and words, not the app's art.

/// The moon's lit shape for a phase, drawn so it reads in one color.
struct MoonShape: View {
    let phase: String
    var size: CGFloat = 26

    var body: some View {
        Canvas { ctx, sz in
            let r = min(sz.width, sz.height) / 2 - 1
            let c = CGPoint(x: sz.width / 2, y: sz.height / 2)
            let disc = Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: r * 2, height: r * 2))
            ctx.stroke(disc, with: .color(.primary.opacity(0.5)), lineWidth: 1.2)
            var lit = Path()
            // Terminator width: -1 (new) … 1 (full), with the lit side on the right while growing.
            let k: CGFloat
            var right = true
            switch phase {
            case "new": k = -1
            case "waxing-crescent": k = -0.5
            case "first-quarter": k = 0
            case "waxing-gibbous": k = 0.5
            case "full": k = 1
            case "waning-gibbous": k = 0.5; right = false
            case "last-quarter": k = 0; right = false
            default: k = -0.5; right = false
            }
            if phase == "new" { return }
            if phase == "full" { ctx.fill(disc, with: .color(.primary)); return }
            lit.addArc(center: c, radius: r, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: !right)
            let ew = abs(k) * r
            lit.addCurve(to: CGPoint(x: c.x, y: c.y - r),
                         control1: CGPoint(x: c.x + (right ? 1 : -1) * (k > 0 ? -ew : ew) * 1.33, y: c.y + r),
                         control2: CGPoint(x: c.x + (right ? 1 : -1) * (k > 0 ? -ew : ew) * 1.33, y: c.y - r))
            ctx.fill(lit, with: .color(.primary))
        }
        .frame(width: size, height: size)
        .widgetAccentable()
    }
}

/// A ring that fills as the full moon gets closer, around the moon's shape.
struct MoonRingView: View {
    let entry: MappedEntry
    var body: some View {
        Gauge(value: entry.progressToFullMoon) {
            Text("Moon")
        } currentValueLabel: {
            VStack(spacing: 1) {
                MoonShape(phase: entry.today?.phase ?? "first-quarter", size: 20)
                Text(fullLabel).font(.system(size: 8, weight: .bold)).lineLimit(1).minimumScaleFactor(0.7)
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .containerBackground(for: .widget) { AccessoryWidgetBackground() }
    }
    var fullLabel: String {
        guard let e = entry.nextMoonEvent, e.kind == "full" else { return (entry.today?.moonSign ?? "").uppercased() }
        return "FULL \(Dates.weekday(Dates.dayKey(e.date)).uppercased())"
    }
}

/// The sign the moon is in, as its symbol.
struct MoonSignView: View {
    let entry: MappedEntry
    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 2) {
                Text(signGlyph(entry.today?.moonSign ?? "")).font(.system(size: 22, weight: .semibold))
                Text("MOON IN\n\((entry.today?.moonSign ?? "").uppercased())")
                    .font(.system(size: 7.5, weight: .bold)).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.7)
            }
        }
        .containerBackground(for: .widget) { Color.clear }
    }
}

/// The Almanac's score for the day out of 10, in a ring filled to match.
struct DayScoreView: View {
    let entry: MappedEntry
    var body: some View {
        let s = entry.today?.score ?? 0
        Gauge(value: s, in: 0...10) {
            Text("Day")
        } currentValueLabel: {
            VStack(spacing: 0) {
                Text(String(format: "%.1f", s)).font(.system(size: 17, weight: .bold))
                Text((entry.today?.scoreWord ?? "").uppercased()).font(.system(size: 6.5, weight: .bold)).lineLimit(1).minimumScaleFactor(0.6)
            }
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .containerBackground(for: .widget) { AccessoryWidgetBackground() }
    }
}

// MARK: - One-line widgets above the clock

struct NextShiftInline: View {
    let entry: MappedEntry
    var body: some View {
        if let n = entry.nextSignChange {
            Text("\(Image(systemName: "moon.fill")) Moon into \(n.sign) \(Dates.clock(n.date, from: entry.date))")
        } else {
            Text("\(Image(systemName: "moon.fill")) Moon in \(entry.today?.moonSign ?? "")")
        }
    }
}

struct MoonCountdownInline: View {
    let entry: MappedEntry
    var body: some View {
        if let e = entry.nextMoonEvent, let d = entry.daysToNextMoonEvent {
            let kind = e.kind == "full" ? "Full" : "New"
            Text("\(Image(systemName: e.kind == "full" ? "circle.fill" : "circle")) " + (d == 0 ? "\(kind) moon tonight" : d == 1 ? "\(kind) moon tomorrow" : "\(kind) moon in \(d) days"))
        } else {
            Text("\(Image(systemName: "moon.fill")) \(entry.today?.phaseName ?? "The moon")")
        }
    }
}

struct TarotInline: View {
    let entry: MappedEntry
    var body: some View {
        Text("\(Image(systemName: "rectangle.portrait")) Today's card: \(entry.today?.card.name ?? "")")
    }
}

struct StreakInline: View {
    let entry: MappedEntry
    var body: some View {
        if let s = entry.journalStreak, s > 0 {
            Text("\(Image(systemName: "pencil")) Journal streak: \(s) \(s == 1 ? "day" : "days")")
        } else {
            Text("\(Image(systemName: "pencil")) Write in your journal today")
        }
    }
}

// MARK: - Wider Lock Screen widgets

struct WeekRectView: View {
    let entry: MappedEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Label("Moon this week", systemImage: "moon.fill").font(.system(size: 12, weight: .bold)).widgetAccentable()
            HStack(spacing: 0) {
                ForEach(Array(entry.week.enumerated()), id: \.offset) { _, d in
                    VStack(spacing: 1) {
                        MoonShape(phase: d.phase, size: 15)
                        Text(String(Dates.weekday(d.date).prefix(1))).font(.system(size: 9, weight: .bold))
                    }
                    .frame(maxWidth: .infinity)
                }
            }
        }
    }
}

struct CountdownRectView: View {
    let entry: MappedEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            if let e = entry.nextMoonEvent {
                Label("\(e.kind == "full" ? "Full" : "New") moon in \(e.sign)", systemImage: e.kind == "full" ? "circle.fill" : "circle")
                    .font(.system(size: 12, weight: .bold)).widgetAccentable()
                Text("\(Dates.weekday(Dates.dayKey(e.date), short: false)) \(Dates.clock(e.date, from: e.date))").font(.system(size: 12.5))
                ProgressView(value: e.kind == "full" ? entry.progressToFullMoon : 1 - entry.progressToFullMoon)
                    .tint(.primary).widgetAccentable()
            }
        }
        .containerBackground(for: .widget) { Color.clear }
    }
}

struct GoodForRectView: View {
    let entry: MappedEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Label("Good for today", systemImage: "moon.fill").font(.system(size: 12, weight: .bold)).widgetAccentable()
            ForEach(Array((entry.today?.goodFor ?? []).prefix(2).enumerated()), id: \.offset) { _, g in
                Text(g).font(.system(size: 12.5)).lineLimit(1).minimumScaleFactor(0.8)
            }
        }
        .containerBackground(for: .widget) { Color.clear }
    }
}

struct TarotRectView: View {
    let entry: MappedEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Label("Today's card", systemImage: "rectangle.portrait").font(.system(size: 12, weight: .bold)).widgetAccentable()
            Text(entry.today?.card.name ?? "").font(.system(size: 13, weight: .bold)).lineLimit(1)
            Text(entry.today?.card.line ?? "").font(.system(size: 12)).lineLimit(1).minimumScaleFactor(0.8)
        }
    }
}

// MARK: - Widget definitions

struct MoonRingWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedMoonRing", provider: MappedProvider()) { MoonRingView(entry: $0) }
            .configurationDisplayName("Moon ring")
            .description("Today's moon in a ring that fills up as the full moon gets closer.")
            .supportedFamilies([.accessoryCircular])
    }
}

struct MoonSignWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedMoonSign", provider: MappedProvider()) { MoonSignView(entry: $0) }
            .configurationDisplayName("Moon's sign")
            .description("The symbol of the sign the moon is in today.")
            .supportedFamilies([.accessoryCircular])
    }
}

struct DayScoreWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedDayScore", provider: MappedProvider()) { DayScoreView(entry: $0) }
            .configurationDisplayName("Day score")
            .description("The Almanac's score for today, out of 10.")
            .supportedFamilies([.accessoryCircular])
    }
}

struct NextShiftWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedNextShift", provider: MappedProvider()) { e in
            NextShiftInline(entry: e).containerBackground(for: .widget) { Color.clear }
        }
        .configurationDisplayName("When the mood shifts")
        .description("The time the moon moves into its next sign.")
        .supportedFamilies([.accessoryInline])
    }
}

struct MoonCountdownWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedMoonCountdown", provider: MappedProvider()) { e in
            MoonCountdownEntry(entry: e)
        }
        .configurationDisplayName("Full moon countdown")
        .description("Days until the next full or new moon.")
        .supportedFamilies([.accessoryInline, .accessoryRectangular])
    }
}

struct MoonCountdownEntry: View {
    let entry: MappedEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        if family == .accessoryInline {
            MoonCountdownInline(entry: entry).containerBackground(for: .widget) { Color.clear }
        } else {
            CountdownRectView(entry: entry)
        }
    }
}

struct TarotWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedTarotCard", provider: MappedProvider()) { e in
            TarotEntry(entry: e)
        }
        .configurationDisplayName("Today's card")
        .description("Your tarot card for the day.")
        .supportedFamilies([.accessoryInline, .accessoryRectangular])
    }
}

struct TarotEntry: View {
    let entry: MappedEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        Group {
            if family == .accessoryInline { TarotInline(entry: entry) } else { TarotRectView(entry: entry) }
        }
        .containerBackground(for: .widget) { Color.clear }
    }
}

struct StreakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedJournalStreak", provider: MappedProvider()) { e in
            StreakInline(entry: e).containerBackground(for: .widget) { Color.clear }
        }
        .configurationDisplayName("Journal streak")
        .description("How many days in a row you've written.")
        .supportedFamilies([.accessoryInline])
    }
}

struct GoodForWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedGoodFor", provider: MappedProvider()) { GoodForRectView(entry: $0) }
            .configurationDisplayName("Good for today")
            .description("What the Almanac says today is good for.")
            .supportedFamilies([.accessoryRectangular])
    }
}

func signGlyph(_ sign: String) -> String {
    // Text presentation (U+FE0E) keeps these as symbols rather than colored emoji.
    let g: [String: String] = [
        "Aries": "\u{2648}", "Taurus": "\u{2649}", "Gemini": "\u{264A}", "Cancer": "\u{264B}",
        "Leo": "\u{264C}", "Virgo": "\u{264D}", "Libra": "\u{264E}", "Scorpio": "\u{264F}",
        "Sagittarius": "\u{2650}", "Capricorn": "\u{2651}", "Aquarius": "\u{2652}", "Pisces": "\u{2653}",
    ]
    return (g[sign] ?? "\u{263D}") + "\u{FE0E}"
}
