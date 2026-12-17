import SwiftUI
import WidgetKit

/// Mapped's own look: the night sky from the app's home page (warm ink, the
/// felt texture, gold stars and a gold glow behind the moon), and parchment in
/// light mode. Colors match the web app's night and day tokens in globals.css.
enum Ink {
    static func bg(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0x100D0A) : Color(hex: 0xF1E6D0) }
    static func fg(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0xE8DFC4) : Color(hex: 0x2C2216) }
    static func muted(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0xAB9F8A) : Color(hex: 0x5F5138) }
    static func gold(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0xE2C785) : Color(hex: 0x7F5E19) }
    static func line(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0xC9A961, alpha: 0.55) : Color(hex: 0x7F5E19, alpha: 0.45) }
    static func hair(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0xC9A961, alpha: 0.24) : Color(hex: 0x967337, alpha: 0.3) }
    static func pillFill(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0x14110E, alpha: 0.55) : Color(hex: 0xFDF8EC, alpha: 0.7) }
    static func cardFill(_ s: ColorScheme) -> Color { s == .dark ? Color(hex: 0x1A1612, alpha: 0.86) : Color(hex: 0xFDF8EC, alpha: 0.9) }
    static let glow = Color(hex: 0xC9A961)
}

enum MFont {
    static func serif(_ size: CGFloat) -> Font { .custom("InstrumentSerif-Regular", size: size) }
    static func italic(_ size: CGFloat) -> Font { .custom("InstrumentSerif-Italic", size: size) }
    static func body(_ size: CGFloat) -> Font { .custom("DMSans-14pt", size: size) }
    static func medium(_ size: CGFloat) -> Font { .custom("DMSans-14ptMedium", size: size) }
    static func bold(_ size: CGFloat) -> Font { .custom("DMSans-14ptBold", size: size) }
}

extension Color {
    init(hex: UInt32, alpha: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: alpha)
    }
}

/// The app's night sky: ink, felt, and a scatter of gold stars that stays the
/// same from one refresh to the next.
struct SkyBackground: View {
    @Environment(\.colorScheme) var scheme
    var seed: UInt64 = 7
    var stars: Int = 30

    var body: some View {
        GeometryReader { geo in
            ZStack {
                Ink.bg(scheme)
                Image(scheme == .dark ? "felt-dark" : "felt-parchment")
                    .resizable(resizingMode: .tile)
                    .opacity(scheme == .dark ? 0.55 : 0.55)
                    .blendMode(scheme == .dark ? .softLight : .normal)
                Canvas { ctx, size in
                    var rng = SeededRandom(seed: seed)
                    for _ in 0..<stars {
                        let x = rng.next() * size.width, y = rng.next() * size.height
                        let r = rng.next() * 0.8 + 0.3
                        let a = rng.next() * 0.5 + 0.2
                        ctx.fill(Path(ellipseIn: CGRect(x: x, y: y, width: r * 2, height: r * 2)),
                                 with: .color(Ink.gold(scheme).opacity(a)))
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
    }
}

struct SeededRandom {
    private var state: UInt64
    init(seed: UInt64) { state = seed &* 0x9E3779B97F4A7C15 | 1 }
    mutating func next() -> CGFloat {
        state ^= state << 13; state ^= state >> 7; state ^= state << 17
        return CGFloat(state % 10_000) / 10_000
    }
}

/// The moon art with its soft gold glow, as on the app's home page.
struct GlowMoon: View {
    let phase: String
    let size: CGFloat
    @Environment(\.colorScheme) var scheme

    var body: some View {
        ZStack {
            Circle()
                .fill(RadialGradient(colors: [Ink.glow.opacity(scheme == .dark ? 0.32 : 0.38), .clear],
                                     center: .center, startRadius: 0, endRadius: size * 1.1))
                .frame(width: size * 2.2, height: size * 2.2)
            Image("moon-\(phase)").resizable().scaledToFit().frame(width: size, height: size)
        }
        .frame(width: size, height: size)
    }
}

/// "do" / "avoid" in gold italic, with its line beside it.
struct LabeledLine: View {
    let label: String
    let text: String
    var size: CGFloat = 14
    @Environment(\.colorScheme) var scheme

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Text(label).font(MFont.italic(size + 4)).foregroundStyle(Ink.gold(scheme)).frame(width: 44, alignment: .leading)
            Text(text).font(MFont.body(size)).foregroundStyle(Ink.fg(scheme)).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
    }
}

/// The gold-edged oval around a do or avoid line.
struct Oval<Content: View>: View {
    @ViewBuilder var content: Content
    @Environment(\.colorScheme) var scheme
    var body: some View {
        content
            .padding(.horizontal, 14).padding(.vertical, 8)
            .background(RoundedRectangle(cornerRadius: 22, style: .continuous).fill(Ink.pillFill(scheme)))
            .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).stroke(Ink.line(scheme), lineWidth: 1))
    }
}

/// A card like the app's Tonight card.
struct TonightCard<Content: View>: View {
    @ViewBuilder var content: Content
    @Environment(\.colorScheme) var scheme
    var body: some View {
        content
            .padding(.horizontal, 14).padding(.vertical, 12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(Ink.cardFill(scheme)))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).stroke(Ink.hair(scheme), lineWidth: 1))
    }
}

struct Eyebrow: View {
    let text: String
    @Environment(\.colorScheme) var scheme
    var body: some View {
        Text(text.uppercased()).font(MFont.bold(10)).tracking(1.3).foregroundStyle(Ink.gold(scheme))
    }
}

/// The week of moons: day, moon, one word.
struct WeekStrip: View {
    let days: [WidgetDay]
    var moonSize: CGFloat = 26
    @Environment(\.colorScheme) var scheme

    var body: some View {
        HStack(spacing: 2) {
            ForEach(Array(days.enumerated()), id: \.offset) { i, d in
                VStack(spacing: 4) {
                    Text(Dates.weekday(d.date)).font(MFont.body(10.5)).foregroundStyle(Ink.muted(scheme))
                    Image("moon-\(d.phase)").resizable().scaledToFit().frame(width: moonSize, height: moonSize)
                        .overlay(Circle().stroke(Ink.glow, lineWidth: d.phase == "full" ? 1.5 : 0).padding(-3))
                    Text(d.word).font(MFont.body(11)).foregroundStyle(i == 0 ? Ink.gold(scheme) : Ink.fg(scheme))
                        .lineLimit(1).minimumScaleFactor(0.8)
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
}

extension View {
    /// The sky behind a Home Screen widget, on iOS 17's container background.
    func mappedSky(seed: UInt64, stars: Int = 30) -> some View {
        containerBackground(for: .widget) { SkyBackground(seed: seed, stars: stars) }
    }
}

func signImage(_ sign: String) -> String { "sign-\(sign.lowercased())" }

/// Lowercase first word, for the gold italic accents ("your Thursday").
func yourDay(_ entry: MappedEntry) -> String {
    "your \(Dates.weekday(Dates.dayKey(entry.date), short: false))"
}
