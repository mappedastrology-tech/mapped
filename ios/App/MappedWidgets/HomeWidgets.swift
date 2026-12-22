import SwiftUI
import WidgetKit

/// What the "your day" part says. The person's reading when the app has saved
/// today's; otherwise what the moon means today and what the Almanac says the
/// day is good for, so the widget is never empty or stale.
struct DayWords {
    let accent: String
    let headline: String
    let rows: [(String, String)]

    init(_ entry: MappedEntry) {
        if let p = entry.personal {
            accent = yourDay(entry)
            headline = p.headline
            rows = [("do", p.doLine), ("avoid", p.avoidLine)].filter { !$0.1.isEmpty }
        } else if let t = entry.today {
            accent = "the moon today"
            headline = t.moonSignLine
            rows = t.goodFor.prefix(2).enumerated().map { ($0.offset == 0 ? "good for" : "and", $0.element) }
        } else {
            accent = "mapped"
            headline = "Open Mapped to set up your widget."
            rows = []
        }
    }
}

// MARK: - Your day (small, medium, large, extra large)

struct YourDayView: View {
    let entry: MappedEntry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme

    var body: some View {
        let w = DayWords(entry)
        let phase = entry.today?.phase ?? "first-quarter"
        switch family {
        case .systemSmall:
            ZStack(alignment: .topLeading) {
                GlowMoon(phase: phase, size: 84).offset(x: 104, y: 92)
                VStack(alignment: .leading, spacing: 6) {
                    Text(w.accent).font(MFont.italic(15)).foregroundStyle(Ink.gold(scheme))
                    Text(w.headline).font(MFont.serif(22)).foregroundStyle(Ink.fg(scheme))
                        .lineLimit(4).minimumScaleFactor(0.8)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

        case .systemMedium:
            ZStack(alignment: .topTrailing) {
                GlowMoon(phase: phase, size: 60)
                VStack(alignment: .leading, spacing: 0) {
                    Text(w.accent).font(MFont.italic(15)).foregroundStyle(Ink.gold(scheme))
                    Text(w.headline).font(MFont.serif(23)).foregroundStyle(Ink.fg(scheme))
                        .lineLimit(2).minimumScaleFactor(0.85).padding(.trailing, 70).padding(.top, 2)
                    Spacer(minLength: 8)
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(Array(w.rows.enumerated()), id: \.offset) { _, r in
                            HStack(alignment: .firstTextBaseline, spacing: 8) {
                                Text(r.0).font(MFont.italic(17)).foregroundStyle(Ink.gold(scheme)).frame(width: 52, alignment: .leading)
                                Text(r.1).font(MFont.body(13)).foregroundStyle(Ink.fg(scheme)).lineLimit(1).minimumScaleFactor(0.85)
                            }
                        }
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            }

        case .systemLarge:
            ZStack(alignment: .topTrailing) {
                GlowMoon(phase: phase, size: 118).offset(x: 34, y: -26)
                VStack(alignment: .leading, spacing: 14) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(w.accent).font(MFont.italic(17)).foregroundStyle(Ink.gold(scheme))
                        Text(w.headline).font(MFont.serif(32)).foregroundStyle(Ink.fg(scheme))
                            .lineLimit(3).minimumScaleFactor(0.8).padding(.trailing, 80)
                    }
                    VStack(spacing: 8) { ForEach(Array(w.rows.enumerated()), id: \.offset) { _, r in Oval { LabeledLine(label: r.0, text: r.1, size: 13.5) } } }
                    Spacer(minLength: 0)
                    MoonCard(entry: entry)
                }
            }

        default:
            // Extra large: the new iOS 27 tall size, which fills Today View on the open iPhone Duo.
            ZStack(alignment: .topTrailing) {
                GlowMoon(phase: phase, size: 130).offset(x: 36, y: -24)
                VStack(alignment: .leading, spacing: 14) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(w.accent).font(MFont.italic(17)).foregroundStyle(Ink.gold(scheme))
                        Text(w.headline).font(MFont.serif(35)).foregroundStyle(Ink.fg(scheme))
                            .lineLimit(3).minimumScaleFactor(0.8).padding(.trailing, 86)
                    }
                    VStack(spacing: 8) { ForEach(Array(w.rows.enumerated()), id: \.offset) { _, r in Oval { LabeledLine(label: r.0, text: r.1, size: 14.5) } } }
                    MoonCard(entry: entry)
                    Spacer(minLength: 0)
                    TonightCard { VStack(alignment: .leading, spacing: 8) { Eyebrow(text: "Your week"); WeekStrip(days: entry.week, moonSize: 32) } }
                }
            }
        }
    }
}

/// "The moon today" card: sign art, the moon's sign and what it means.
struct MoonCard: View {
    let entry: MappedEntry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        TonightCard {
            HStack(spacing: 12) {
                if let t = entry.today {
                    Image(signImage(t.moonSign)).resizable().scaledToFit().frame(width: 48, height: 48)
                    VStack(alignment: .leading, spacing: 2) {
                        Eyebrow(text: "The moon today")
                        Text("Moon in \(t.moonSign)").font(MFont.serif(20)).foregroundStyle(Ink.fg(scheme))
                        Text(t.moonSignLine).font(MFont.body(13)).foregroundStyle(Ink.muted(scheme)).lineLimit(2)
                    }
                }
            }
        }
    }
}

// MARK: - The moon leads (large, extra large)

struct MoonLeadsView: View {
    let entry: MappedEntry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme

    var body: some View {
        let w = DayWords(entry)
        let t = entry.today
        let xl = family != .systemLarge
        VStack(spacing: 14) {
            VStack(spacing: 8) {
                GlowMoon(phase: t?.phase ?? "first-quarter", size: xl ? 96 : 84)
                if let t { Text("\(t.phaseName.lowercased()) in \(t.moonSign)").font(MFont.italic(17)).foregroundStyle(Ink.gold(scheme)) }
                Text(w.headline).font(MFont.serif(xl ? 30 : 28)).foregroundStyle(Ink.fg(scheme))
                    .multilineTextAlignment(.center).lineLimit(3).minimumScaleFactor(0.8)
            }
            if xl {
                VStack(spacing: 8) { ForEach(Array(w.rows.enumerated()), id: \.offset) { _, r in Oval { LabeledLine(label: r.0, text: r.1, size: 14.5) } } }
                Spacer(minLength: 0)
                TonightCard { VStack(alignment: .leading, spacing: 8) { Eyebrow(text: "Your week"); WeekStrip(days: entry.week, moonSize: 32) } }
            } else {
                Spacer(minLength: 0)
                TonightCard {
                    VStack(alignment: .leading, spacing: 8) {
                        ForEach(Array(w.rows.enumerated()), id: \.offset) { i, r in
                            if i > 0 { Rectangle().fill(Ink.hair(scheme)).frame(height: 1) }
                            LabeledLine(label: r.0, text: r.1, size: 14)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// MARK: - Today's moon (small)

struct TodaysMoonView: View {
    let entry: MappedEntry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        VStack(spacing: 6) {
            GlowMoon(phase: entry.today?.phase ?? "first-quarter", size: 76)
            Text(entry.today?.phaseName ?? "The moon").font(MFont.serif(20)).foregroundStyle(Ink.fg(scheme)).lineLimit(1).minimumScaleFactor(0.8)
            Text((entry.today?.phaseLine ?? "").lowercased().replacingOccurrences(of: ".", with: ""))
                .font(MFont.italic(14.5)).foregroundStyle(Ink.gold(scheme)).multilineTextAlignment(.center).lineLimit(2)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// MARK: - The moon this week (medium)

struct MoonWeekView: View {
    let entry: MappedEntry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        VStack(spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text("the moon this week").font(MFont.italic(16)).foregroundStyle(Ink.gold(scheme))
                Spacer()
                if let e = entry.nextMoonEvent {
                    Text("\(e.kind == "full" ? "Full" : "New") moon \(Dates.weekday(Dates.dayKey(e.date), short: false))")
                        .font(MFont.body(11.5)).foregroundStyle(Ink.muted(scheme))
                }
            }
            WeekStrip(days: entry.week)
            if let e = entry.nextMoonEvent {
                Text(e.kind == "full"
                     ? "The full moon in \(e.sign) is a good night to let go of something heavy."
                     : "The new moon in \(e.sign) is a good night to set one intention.")
                    .font(MFont.body(12.5)).foregroundStyle(Ink.fg(scheme)).multilineTextAlignment(.center).lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// MARK: - Widget definitions

struct YourDayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedYourDay", provider: MappedProvider()) { entry in
            YourDayView(entry: entry).mappedSky(seed: 4)
        }
        .configurationDisplayName("Your day")
        .description("Your line for the day, what to do and avoid, and the moon.")
        .supportedFamilies(WidgetFamilies.withExtraLarge([.systemSmall, .systemMedium, .systemLarge]))
    }
}

struct MoonLeadsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedMoonLeads", provider: MappedProvider()) { entry in
            MoonLeadsView(entry: entry).mappedSky(seed: 7)
        }
        .configurationDisplayName("The moon and your day")
        .description("Today's moon first, then your line and what to do and avoid.")
        .supportedFamilies(WidgetFamilies.withExtraLarge([.systemLarge]))
    }
}

struct TodaysMoonWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedTodaysMoon", provider: MappedProvider()) { entry in
            TodaysMoonView(entry: entry).mappedSky(seed: 3, stars: 16)
        }
        .configurationDisplayName("Today's moon")
        .description("The moon tonight and what this part of the month is for.")
        .supportedFamilies([.systemSmall])
    }
}

struct MoonWeekWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MappedMoonWeek", provider: MappedProvider()) { entry in
            MoonWeekEntryView(entry: entry)
        }
        .configurationDisplayName("The moon this week")
        .description("Seven days of moons with the mood of each day.")
        .supportedFamilies([.systemMedium, .accessoryRectangular])
    }
}

struct MoonWeekEntryView: View {
    let entry: MappedEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        if family == .accessoryRectangular {
            WeekRectView(entry: entry).containerBackground(for: .widget) { Color.clear }
        } else {
            MoonWeekView(entry: entry).mappedSky(seed: 5)
        }
    }
}

enum WidgetFamilies {
    /// Adds the tall extra large size where the iOS 27 SDK has it.
    static func withExtraLarge(_ base: [WidgetFamily]) -> [WidgetFamily] {
        #if compiler(>=6.3)
        if #available(iOS 27.0, *) { return base + [.systemExtraLargePortrait] }
        #endif
        return base
    }
}
