import ActivityKit
import SwiftUI
import UIKit
import WidgetKit

private let gold = Color(red: 1, green: 0.81, blue: 0.39)
private let ruby = Color(red: 1, green: 0.24, blue: 0.32)
private let violet = Color(red: 0.72, green: 0.41, blue: 1)

// Render at one physical pixel per cell. WidgetKit can snapshot a static
// image, and nearest-neighbor scaling keeps the outline clean at either size.
private struct Sprite: View {
    let rows: [String]
    var accent: UInt32 = 0xe83a42
    var shade: UInt32 = 0x891934

    private var bitmap: UIImage {
        let palette: [Character: UInt32] = [
            "k": 0x100e1e, "d": 0x363552, "s": 0x72799b, "l": 0xb3cce7,
            "w": 0xfffaed, "g": 0xffc34d, "o": 0xef6925, "b": 0x88462c,
            "a": accent, "h": shade, "m": 0x55ffac, "t": 0x128773,
            "p": 0xc78aff, "v": 0x773cd1, "u": 0x39206b
        ]
        let size = CGSize(width: CGFloat(rows.map(\.count).max() ?? 1), height: CGFloat(rows.count))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).image { renderer in
            for (y, row) in rows.enumerated() {
                for (x, key) in row.enumerated() {
                    guard let rgb = palette[key] else { continue }
                    UIColor(red: CGFloat(rgb >> 16) / 255,
                            green: CGFloat((rgb >> 8) & 255) / 255,
                            blue: CGFloat(rgb & 255) / 255, alpha: 1).setFill()
                    renderer.fill(CGRect(x: x, y: y, width: 1, height: 1))
                }
            }
        }
    }

    var body: some View {
        Image(uiImage: bitmap).renderingMode(.original)
            .resizable().interpolation(.none).scaledToFit().accessibilityHidden(true)
    }
}

private let helm = [
    "..haaaa....",
    ".haaooaa...",
    ".ah..hag...",
    "....sllwl..",
    "...slwwlll.",
    "...sllsssss",
    "...dskkkkkk",
    "...dsllwlwl",
    "....dlslsls",
    ".....dsssd."
]

private func hero(_ name: String, portrait: Bool = false) -> Sprite {
    let body = [
        "..aahgllgs....lw",
        ".ahslwsslls..lw.",
        ".hdslslgdssglw..",
        ".h.ddgggd..gg...",
        "ah.slsdls.s..g..",
        "...ds..ds.......",
        "..slls.slls....."
    ]
    let rows = portrait ? helm : helm + body
    switch name.lowercased() {
    case "amazon": return Sprite(rows: rows, accent: 0x52e79d, shade: 0x197758)
    case "barbarian": return Sprite(rows: rows, accent: 0xff9a36, shade: 0xa64420)
    case "necromancer": return Sprite(rows: rows, accent: 0xcc8cff, shade: 0x7239b5)
    default: return Sprite(rows: rows)
    }
}

private func companion(_ id: String?) -> Sprite {
    if id == "demon" {
        return Sprite(rows: [
            "......g...g.", "....a.agaga.", "..a.a.aaaag.", "a.hahhaakag.",
            "haaaaahggggg", ".hhaggggg...", "...ah..ah..."
        ])
    }
    let beagle = id == "beagle"
    return Sprite(rows: [
        beagle ? ".......aaa.." : "......h..h..",
        beagle ? "......haaaa." : "......ah.ah.",
        "a.....haaaa.", "wa....hawaw.", ".haaaaawkwwk",
        "..haaawwwww.", "..hwwwwww...", "..wa...wa...", "..ww...ww..."
    ], accent: beagle ? 0xc5793d : 0x93a4c1, shade: beagle ? 0x743222 : 0x485371)
}

private let lich = [
    "...........ppp.....",
    "...m.....ppvvvvu...",
    "..tm....pvvuuuvvu..",
    ".tmwm..pvuukkkkuvu.",
    ".mwwt.pvukwwwwlkuv.",
    "..mt..vukwkkwkkwku.",
    ".g.g..uukwmkwmklku.",
    "..g...uvklwkwwlku..",
    "..b....uvkwwlwkuv..",
    "..b...vvvuggguvvvu.",
    ".lwllpvugvpgpvguvvu",
    "..b.uuuuvvgvvvuuwl.",
    "..b....uvvguuvvu...",
    "..b...uvpvguuvvvu..",
    "..b...uvvuguvvupvu.",
    "..b..uvvuuguvvuuvu.",
    "..b.uvuu.uuu.uu..uu"
]
private let skeleton = [
    "....lllll...", "...lwwwwwl..", "...wkkwkkw..", "...lgkwgkl..",
    "....wwklw...", ".....lsl....", "w...aagaaa..", "lw.lslllsll.",
    ".lg..sls..l.", ".gg..lll....", "....ls.sl...", "....s...s...",
    "...ll..ll..."
]
private let torch = ["..o..", "..go.", ".ogg.", "ogwgo", ".gwg.", ".bbb.", "..g..", "..b.."]
private let heart = [".aa.aa.", "aawaaaa", "aaaaaaa", ".aaaaa.", "..aha..", "...h..."]
private let flask = ["..bbb..","..lwl..","..l.l..",".lw..l.","lwggggl","lggggol",".loool.","..lll.."]
private let stairs = [".......gl",".......ss",".....llss",".....ssdd","...llssdd","...ssdddd",".llssdddd"]

private struct Sconce: View {
    var body: some View {
        Sprite(rows: torch).frame(width: 10, height: 16)
            .background(RadialGradient(colors: [.orange.opacity(0.55), .clear],
                                       center: .center, startRadius: 1, endRadius: 26)
                .frame(width: 54, height: 54))
    }
}

@available(iOS 16.1, *)
private struct Encounter: View {
    let state: HollowDiceActivityAttributes.ContentState
    private var boss: Bool { state.isBoss ?? (state.phase == "boss") }
    private var step: CGFloat { (state.walkFrame ?? 0).isMultiple(of: 2) ? 0 : 3 }

    var body: some View {
        ZStack(alignment: .bottom) {
            VStack(spacing: 1) {
                ForEach(0..<5) { row in
                    HStack(spacing: 1) {
                        ForEach(0..<16) { col in
                            Rectangle().fill(Color(red: 0.18, green: 0.15, blue: 0.25))
                                .opacity((col + row).isMultiple(of: 3) ? 0.46 : 0.65)
                        }
                    }
                    .offset(x: row.isMultiple(of: 2) ? 0 : -10)
                }
                Rectangle().fill(Color.gray.opacity(0.5)).frame(height: 2)
            }
            .mask(LinearGradient(colors: [.clear, .white, .white, .white, .clear],
                                 startPoint: .leading, endPoint: .trailing))
            HStack {
                Sconce()
                Spacer()
                Sconce()
            }
            .padding(.horizontal, 26).padding(.bottom, 23)
            HStack(alignment: .bottom, spacing: 4) {
                companion(state.petID).frame(width: 32, height: 24)
                hero(state.heroClass).frame(width: 48, height: 51).offset(x: step)
                Spacer(minLength: 8)
                if state.enemyHp > 0 {
                    Sprite(rows: boss ? lich : skeleton)
                        .frame(width: boss ? 57 : 39, height: boss ? 51 : 42)
                        .offset(x: -step)
                } else {
                    Sprite(rows: stairs).frame(width: 36, height: 28)
                }
            }
            .padding(.horizontal, 48).padding(.bottom, 2)
            .animation(.easeOut(duration: 0.24), value: state.walkFrame)
        }
        .frame(height: 54).clipped().accessibilityHidden(true)
    }
}
private struct Meter: View {
    let name: String
    let hp: Int
    let maximum: Int
    let color: Color

    var body: some View {
        let fraction = min(1, max(0, Double(hp) / Double(max(1, maximum))))
        VStack(spacing: 3) {
            HStack(spacing: 3) {
                Text(name.uppercased())
                Spacer(minLength: 0)
                Text("\(hp)/\(maximum)").layoutPriority(1)
            }
            .font(.system(size: 10, weight: .bold, design: .monospaced))
            .foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75)
            HStack(spacing: 2) {
                ForEach(0..<14) { index in
                    Rectangle().fill(color.opacity(Double(index) < fraction * 14 ? 1 : 0.22))
                }
            }
            .frame(height: 5)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }
}

private struct Heading: View {
    let title: String
    var body: some View {
        Text(title).font(.system(size: 12, weight: .black, design: .monospaced))
            .tracking(0.6).foregroundStyle(gold).lineLimit(1).minimumScaleFactor(0.75)
    }
}

@available(iOS 16.1, *)
private struct BattlePanel: View {
    let state: HollowDiceActivityAttributes.ContentState

    private var opponent: String {
        if state.paused { return "Paused" }
        if state.phase == "combat" { return state.enemyName }
        if state.phase == "boss" { return "Boss" }
        return phaseTitle(state.phase)
    }

    var body: some View {
        VStack(spacing: 5) {
            Encounter(state: state)
            HStack(spacing: 16) {
                Meter(name: state.heroClass, hp: state.heroHp, maximum: state.heroMaxHp, color: ruby)
                if state.enemyHp > 0 {
                    Meter(name: opponent, hp: state.enemyHp, maximum: state.enemyMaxHp, color: violet)
                        .accessibilityHint(Text(state.enemyName))
                } else {
                    Heading(title: opponent.uppercased()).frame(maxWidth: .infinity)
                }
            }
            .padding(.horizontal, 8)
            HStack(spacing: 10) {
                Link(destination: URL(string: state.paused ? "HollowDice://resume" : "HollowDice://pause")!) {
                    Label(state.paused ? "Resume" : "Pause",
                          systemImage: state.paused ? "play.fill" : "pause.fill")
                        .frame(maxWidth: .infinity, minHeight: 32)
                        .background(Color.white.opacity(0.14), in: Capsule())
                }
                Link(destination: URL(string: "HollowDice://potion")!) {
                    HStack(spacing: 6) {
                        Sprite(rows: flask).frame(width: 14, height: 16)
                        Text("Potions")
                    }
                    .foregroundStyle(state.potionAvailable ? gold : .white.opacity(0.72))
                    .frame(maxWidth: .infinity, minHeight: 32)
                    .background(Color.white.opacity(0.14), in: Capsule())
                }
                .accessibilityLabel(state.potionAvailable ? "Potion status, available" : "Potion status, empty")
            }
            .font(.system(size: 13, weight: .bold, design: .rounded))
            .foregroundStyle(.white).padding(.horizontal, 8)
        }
    }
}

@available(iOS 16.1, *)
struct HollowDiceActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HollowDiceActivityAttributes.self) { context in
            VStack(spacing: 3) {
                HStack {
                    Heading(title: "HOLLOW DICE")
                    Spacer()
                    Heading(title: "FLOOR \(context.state.floor)")
                }
                .padding(.horizontal, 8)
                BattlePanel(state: context.state)
            }
            .padding(.horizontal, 10).padding(.vertical, 8)
            .activityBackgroundTint(.black)
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Heading(title: "HOLLOW DICE").padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Heading(title: "FLOOR \(context.state.floor)").padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    BattlePanel(state: context.state)
                }
            } compactLeading: {
                hero(context.state.heroClass, portrait: true).frame(width: 24, height: 22)
                    .accessibilityElement(children: .ignore).accessibilityLabel(Text(context.state.heroClass))
            } compactTrailing: {
                HStack(spacing: 3) {
                    Sprite(rows: heart).frame(width: 12, height: 11)
                    Text("F\(context.state.floor)")
                        .font(.system(size: 12, weight: .black, design: .monospaced))
                        .lineLimit(1).minimumScaleFactor(0.75)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Floor \(context.state.floor), \(context.state.heroHp) HP")
            } minimal: {
                hero(context.state.heroClass, portrait: true).frame(width: 22, height: 20)
                    .accessibilityElement(children: .ignore).accessibilityLabel("Floor \(context.state.floor)")
            }
        }
    }
}

@available(iOS 16.1, *)
private func phaseTitle(_ phase: String) -> String {
    switch phase {
    case "boss": return "Boss encounter"
    case "legendary": return "Legendary loot"
    case "defeat": return "Run defeated"
    case "paused": return "Run paused"
    case "shop": return "Workshop"
    case "dice": return "Dice roll"
    case "combat": return "Combat"
    default: return "Exploring"
    }
}

@main
struct HollowDiceWidgetBundle: WidgetBundle {
    var body: some Widget {
        if #available(iOS 16.1, *) {
            HollowDiceActivityWidget()
        }
    }
}
