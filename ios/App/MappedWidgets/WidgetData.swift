import Foundation
import WidgetKit

/// The snapshot the Mapped app saves for its widgets (src/lib/widgets/widgetData.ts).
///
/// The app writes it to the shared App Group each time it opens. It holds the
/// next seven days of the sky, the day's tarot card and Almanac lines, and the
/// person's reading for one day. It never holds a sign-in or a token.
enum MappedShared {
    static let appGroup = "group.com.mappedastrology.app"
    static let dataKey = "mappedWidgetData"
}

struct WidgetCard: Codable { let id: String; let name: String; let line: String }

struct WidgetDay: Codable {
    let date: String
    let phase: String
    let phaseName: String
    let phaseLine: String
    let lit: Int
    let moonSign: String
    let moonSignLine: String
    let word: String
    let goodFor: [String]
    let score: Double
    let scoreWord: String
    let card: WidgetCard
}

struct WidgetPersonal: Codable { let date: String; let headline: String; let doLine: String; let avoidLine: String }
struct SignChange: Codable { let at: String; let sign: String }
struct MoonEvent: Codable { let at: String; let kind: String; let sign: String }

struct WidgetData: Codable {
    let v: Int
    let generatedAt: String
    let days: [WidgetDay]
    let signChanges: [SignChange]
    let moonEvents: [MoonEvent]
    let personal: WidgetPersonal?
    let journalStreak: Int?
    let streakDate: String

    static func load() -> WidgetData? {
        guard let json = UserDefaults(suiteName: MappedShared.appGroup)?.string(forKey: MappedShared.dataKey),
              let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(WidgetData.self, from: data)
    }
}

// MARK: - Dates

enum Dates {
    static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f
    }()
    static let isoPlain = ISO8601DateFormatter()

    static func parse(_ s: String) -> Date? { iso.date(from: s) ?? isoPlain.date(from: s) }

    static func dayKey(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    static func weekday(_ key: String, short: Bool = true) -> String {
        guard let d = dateFromKey(key) else { return "" }
        let f = DateFormatter()
        f.locale = Locale.current
        f.dateFormat = short ? "EEE" : "EEEE"
        return f.string(from: d)
    }

    static func dateFromKey(_ key: String) -> Date? {
        let parts = key.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        return Calendar.current.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 12))
    }

    /// "8:34 AM" today, "Sat 2:30 PM" on another day.
    static func clock(_ d: Date, from now: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale.current
        f.dateFormat = Calendar.current.isDate(d, inSameDayAs: now) ? "h:mm a" : "EEE h:mm a"
        return f.string(from: d)
    }
}

// MARK: - What one moment of the widget shows

struct MappedEntry: TimelineEntry {
    let date: Date
    let data: WidgetData?

    var today: WidgetDay? {
        guard let data else { return nil }
        let key = Dates.dayKey(date)
        return data.days.first { $0.date == key } ?? data.days.first
    }

    /// The days from today on, for the week strip.
    var week: [WidgetDay] {
        guard let data else { return [] }
        let key = Dates.dayKey(date)
        let rest = data.days.filter { $0.date >= key }
        return Array((rest.isEmpty ? data.days : rest).prefix(7))
    }

    /// The person's reading, only on the day it was written for.
    var personal: WidgetPersonal? {
        guard let p = data?.personal, p.date == Dates.dayKey(date) else { return nil }
        return p
    }

    var nextSignChange: (date: Date, sign: String)? {
        guard let data else { return nil }
        for c in data.signChanges { if let d = Dates.parse(c.at), d > date { return (d, c.sign) } }
        return nil
    }

    var nextMoonEvent: (date: Date, kind: String, sign: String)? {
        guard let data else { return nil }
        let upcoming = data.moonEvents.compactMap { e -> (Date, String, String)? in
            guard let d = Dates.parse(e.at), d > date else { return nil }
            return (d, e.kind, e.sign)
        }.sorted { $0.0 < $1.0 }
        guard let first = upcoming.first else { return nil }
        return (first.0, first.1, first.2)
    }

    /// Whole days from today to the next full or new moon (0 = today).
    var daysToNextMoonEvent: Int? {
        guard let e = nextMoonEvent else { return nil }
        let cal = Calendar.current
        return cal.dateComponents([.day], from: cal.startOfDay(for: date), to: cal.startOfDay(for: e.date)).day
    }

    /// How far through the wait for the full moon we are, 0–1, for the rings and bars.
    var progressToFullMoon: Double {
        guard let today, let e = nextMoonEvent, e.kind == "full" else {
            return Double(today?.lit ?? 0) / 100
        }
        let total = 14.77 * 24 * 3600
        let left = e.date.timeIntervalSince(date)
        return max(0, min(1, 1 - left / total))
    }

    var journalStreak: Int? {
        guard let data, let s = data.journalStreak else { return nil }
        let key = Dates.dayKey(date)
        // A streak saved yesterday still counts today; it only breaks after a whole missed day.
        if data.streakDate == key { return s }
        if let saved = Dates.dateFromKey(data.streakDate), let now = Dates.dateFromKey(key),
           let gap = Calendar.current.dateComponents([.day], from: saved, to: now).day, gap == 1 { return s }
        return nil
    }
}

// MARK: - Timeline

struct MappedProvider: TimelineProvider {
    func placeholder(in context: Context) -> MappedEntry { MappedEntry(date: Date(), data: SampleData.data) }

    func getSnapshot(in context: Context, completion: @escaping (MappedEntry) -> Void) {
        completion(MappedEntry(date: Date(), data: WidgetData.load() ?? SampleData.data))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<MappedEntry>) -> Void) {
        let data = WidgetData.load()
        let now = Date()
        let cal = Calendar.current
        var dates: Set<Date> = [now]
        // Every local midnight for the week the snapshot covers.
        for i in 1...7 { if let d = cal.date(byAdding: .day, value: i, to: cal.startOfDay(for: now)) { dates.insert(d) } }
        // The moment the moon changes sign, so "next change" lines move on.
        for c in data?.signChanges ?? [] { if let d = Dates.parse(c.at), d > now { dates.insert(d.addingTimeInterval(1)) } }
        for e in data?.moonEvents ?? [] { if let d = Dates.parse(e.at), d > now { dates.insert(d.addingTimeInterval(1)) } }
        let entries = dates.sorted().map { MappedEntry(date: $0, data: data) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

/// Shown in the widget gallery before the app has saved anything.
enum SampleData {
    static var data: WidgetData {
        let key = Dates.dayKey(Date())
        let day = WidgetDay(date: key, phase: "first-quarter", phaseName: "Half moon", phaseLine: "Push on what you started.",
                            lit: 54, moonSign: "Aries", moonSignLine: "Energy comes back today.", word: "Start",
                            goodFor: ["Starting a new project", "Having that hard conversation"], score: 7.4, scoreWord: "Favorable",
                            card: WidgetCard(id: "major-0", name: "The Fool", line: "New beginnings and innocence."))
        var days: [WidgetDay] = []
        for i in 0..<7 {
            let d = Calendar.current.date(byAdding: .day, value: i, to: Date()) ?? Date()
            days.append(WidgetDay(date: Dates.dayKey(d), phase: i == 6 ? "full" : (i == 0 ? "first-quarter" : "waxing-gibbous"),
                                  phaseName: day.phaseName, phaseLine: day.phaseLine, lit: 54 + i * 7, moonSign: day.moonSign,
                                  moonSignLine: day.moonSignLine, word: ["Start", "Ask", "Rest", "Savor", "Tidy", "Talk", "Let go"][i],
                                  goodFor: day.goodFor, score: day.score, scoreWord: day.scoreWord, card: day.card))
        }
        return WidgetData(v: 1, generatedAt: Dates.isoPlain.string(from: Date()), days: days, signChanges: [], moonEvents: [],
                          personal: WidgetPersonal(date: key, headline: "Finish one thing before you start another.",
                                                   doLine: "Send the email you keep redrafting.",
                                                   avoidLine: "Don't sign up for anything new tonight."),
                          journalStreak: 6, streakDate: key)
    }
}
