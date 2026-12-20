import WidgetKit
import SwiftUI
import ActivityKit

@available(iOS 16.1, *)
private struct PixelArtSpriteView: View {
    let rows: [String]
    let palette: [Character: Color]

    var body: some View {
        Canvas { context, size in
            let pixels = rows.map { Array($0) }
            let columns = max(pixels.map(\.count).max() ?? 1, 1)
            let rowCount = max(pixels.count, 1)
            let cell = min(size.width / CGFloat(columns), size.height / CGFloat(rowCount))
            let originX = (size.width - CGFloat(columns) * cell) / 2
            let originY = (size.height - CGFloat(rowCount) * cell) / 2

            for (rowIndex, row) in pixels.enumerated() {
                for (columnIndex, pixel) in row.enumerated() {
                    guard let color = palette[pixel] else { continue }
                    let rect = CGRect(
                        x: originX + CGFloat(columnIndex) * cell,
                        y: originY + CGFloat(rowIndex) * cell,
                        width: cell,
                        height: cell
                    )
                    context.fill(Path(rect), with: .color(color))
                }
            }
        }
        .accessibilityHidden(true)
    }
}

@available(iOS 16.1, *)
private struct PixelHealthBar: View {
    let value: Double
    let color: Color

    var body: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                Rectangle().fill(Color.black.opacity(0.72))
                Rectangle()
                    .fill(color)
                    .frame(width: geometry.size.width * min(max(value, 0), 1))
            }
            .overlay(Rectangle().stroke(Color.black, lineWidth: 1))
        }
        .frame(height: 5)
        .accessibilityHidden(true)
    }
}

@available(iOS 16.1, *)
private struct DungeonBackdrop: View {
    let frame: Int

    var body: some View {
        Canvas { context, size in
            context.fill(
                Path(CGRect(origin: .zero, size: size)),
                with: .color(Color(red: 0.055, green: 0.065, blue: 0.10))
            )

            let wallHeight = size.height * 0.3
            let tileWidth = max(14, size.width / 8)
            let tileHeight = max(10, size.height / 4)
            let columns = Int(size.width / tileWidth) + 2
            let wallRows = Int(wallHeight / tileHeight) + 1

            for row in 0..<wallRows {
                for column in 0..<columns {
                    let offset = row.isMultiple(of: 2) ? 0 : tileWidth / 2
                    let rect = CGRect(
                        x: CGFloat(column) * tileWidth - offset,
                        y: CGFloat(row) * tileHeight,
                        width: tileWidth - 1,
                        height: tileHeight - 1
                    )
                    let shade = (row + column).isMultiple(of: 2) ? 0.13 : 0.17
                    context.fill(
                        Path(rect),
                        with: .color(Color(red: shade, green: shade, blue: shade + 0.055))
                    )
                }
            }

            let floorRows = Int((size.height - wallHeight) / tileHeight) + 2
            for row in 0..<floorRows {
                for column in 0..<columns {
                    let offset = row.isMultiple(of: 2) ? 0 : tileWidth / 2
                    let rect = CGRect(
                        x: CGFloat(column) * tileWidth - offset,
                        y: wallHeight + CGFloat(row) * tileHeight,
                        width: tileWidth - 1,
                        height: tileHeight - 1
                    )
                    let shade = (row + column).isMultiple(of: 2) ? 0.095 : 0.12
                    context.fill(
                        Path(rect),
                        with: .color(Color(red: shade, green: shade, blue: shade + 0.055))
                    )
                }
            }

            context.fill(
                Path(CGRect(x: 0, y: wallHeight - 2, width: size.width, height: 3)),
                with: .color(Color(red: 0.48, green: 0.39, blue: 0.27))
            )

            for x in [size.width * 0.11, size.width * 0.89] {
                let torchY = wallHeight * 0.42
                context.fill(
                    Path(CGRect(x: x - 2, y: torchY, width: 4, height: 12)),
                    with: .color(Color(red: 0.48, green: 0.24, blue: 0.13))
                )
                let flame = frame.isMultiple(of: 2)
                    ? CGRect(x: x - 4, y: torchY - 5, width: 8, height: 7)
                    : CGRect(x: x - 3, y: torchY - 7, width: 6, height: 9)
                context.fill(
                    Path(flame),
                    with: .color(Color(red: 1, green: 0.66, blue: 0.27))
                )
                context.fill(
                    Path(CGRect(x: x - 1, y: torchY - 3, width: 2, height: 4)),
                    with: .color(Color(red: 1, green: 0.91, blue: 0.57))
                )
            }

            for step in 0..<4 {
                let width = size.width * (0.13 - CGFloat(step) * 0.018)
                let rect = CGRect(
                    x: size.width * 0.85 + CGFloat(step) * 2,
                    y: size.height * 0.56 + CGFloat(step) * 6,
                    width: width,
                    height: 4
                )
                context.fill(
                    Path(rect),
                    with: .color(Color(red: 0.42, green: 0.45, blue: 0.48))
                )
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityHidden(true)
    }
}

@available(iOS 16.1, *)
private struct PixelDungeonSceneView: View {
    let state: HollowDiceActivityAttributes.ContentState
    var compact = false

    private var frame: Int {
        ((state.walkFrame ?? 0) % 4 + 4) % 4
    }

    private var armorColor: Color {
        let name = state.heroClass.lowercased()
        if name.contains("amazon") {
            return Color(red: 0.19, green: 0.48, blue: 0.34)
        }
        if name.contains("barbar") {
            return Color(red: 0.62, green: 0.27, blue: 0.19)
        }
        if name.contains("necro") {
            return Color(red: 0.42, green: 0.3, blue: 0.62)
        }
        return Color(red: 0.28, green: 0.43, blue: 0.58)
    }

    private var heroPalette: [Character: Color] {
        [
            "K": Color(red: 0.055, green: 0.055, blue: 0.09),
            "H": armorColor,
            "L": Color(red: 0.96, green: 0.77, blue: 0.38),
            "S": Color(red: 0.84, green: 0.57, blue: 0.4)
        ]
    }

    private var enemyPalette: [Character: Color] {
        let boss = state.phase == "boss"
        return [
            "K": Color(red: 0.07, green: 0.045, blue: 0.08),
            "H": boss ? Color(red: 0.53, green: 0.2, blue: 0.24) : Color(red: 0.25, green: 0.43, blue: 0.34),
            "R": boss ? Color(red: 0.84, green: 0.31, blue: 0.31) : Color(red: 0.46, green: 0.67, blue: 0.42),
            "G": Color(red: 0.98, green: 0.76, blue: 0.34)
        ]
    }

    private var enemyRows: [String] {
        state.phase == "boss" ? bossSpriteRows : enemySpriteRows
    }

    var body: some View {
        GeometryReader { geometry in
            let size = geometry.size
            let engaged = state.phase == "combat" || state.phase == "boss" || state.phase == "dice"
            let runningPositions: [CGFloat] = [0.19, 0.31, 0.43, 0.55]
            let heroX = size.width * (engaged ? (frame.isMultiple(of: 2) ? 0.34 : 0.4) : runningPositions[frame])
            let heroY = size.height * (frame.isMultiple(of: 2) ? 0.68 : 0.64)
            let enemyX = size.width * (engaged ? 0.74 : 0.83)
            let enemyY = size.height * (frame.isMultiple(of: 2) ? 0.66 : 0.62)

            ZStack(alignment: .topLeading) {
                DungeonBackdrop(frame: frame)

                if state.enemyHp > 0 {
                    VStack(spacing: 2) {
                        PixelHealthBar(
                            value: Double(max(0, state.enemyHp)) / Double(max(1, state.enemyMaxHp)),
                            color: state.phase == "boss"
                                ? Color(red: 0.95, green: 0.53, blue: 0.39)
                                : Color(red: 0.68, green: 0.8, blue: 0.49)
                        )
                        PixelArtSpriteView(rows: enemyRows, palette: enemyPalette)
                            .frame(width: compact ? 19 : (state.phase == "boss" ? 33 : 27),
                                   height: compact ? 24 : (state.phase == "boss" ? 43 : 36))
                    }
                    .frame(width: compact ? 22 : 38)
                    .position(x: enemyX, y: enemyY)
                    .transition(.opacity)
                }

                VStack(spacing: 2) {
                    PixelHealthBar(
                        value: Double(max(0, state.heroHp)) / Double(max(1, state.heroMaxHp)),
                        color: Color(red: 0.56, green: 0.86, blue: 0.58)
                    )
                    PixelArtSpriteView(rows: heroSpriteRows(frame: frame), palette: heroPalette)
                        .id(frame % 2)
                        .transition(.opacity)
                        .frame(width: compact ? 19 : 30, height: compact ? 25 : 41)
                }
                .frame(width: compact ? 22 : 36)
                .position(x: heroX, y: heroY)

                if !compact {
                    VStack {
                        HStack(spacing: 4) {
                            Text("F\(state.floor)")
                            Text("·")
                            Text(phaseTitle(state.phase))
                        }
                        .font(.system(size: 9, weight: .bold, design: .monospaced))
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 3)
                        .background(Color.black.opacity(0.62))

                        Spacer()

                        HStack {
                            Text(state.heroClass.uppercased())
                            Spacer(minLength: 4)
                            Text(state.enemyHp > 0 ? state.enemyName.uppercased() : "STAIRS AHEAD")
                                .lineLimit(1)
                                .minimumScaleFactor(0.7)
                        }
                        .font(.system(size: 8, weight: .bold, design: .monospaced))
                        .foregroundStyle(Color.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 3)
                        .background(Color.black.opacity(0.62))
                    }
                    .padding(5)
                }
            }
            .frame(width: size.width, height: size.height)
            .animation(.linear(duration: 1.15), value: state.walkFrame)
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .overlay {
                RoundedRectangle(cornerRadius: 8)
                    .stroke(Color(red: 0.43, green: 0.55, blue: 0.48), lineWidth: 1)
            }
        }
        .frame(height: compact ? 50 : 112)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Pixel dungeon scene, floor \(state.floor), \(phaseTitle(state.phase))")
    }
}

@available(iOS 16.1, *)
private struct LiveHealthView: View {
    let name: String
    let hp: Int
    let maximum: Int
    let color: Color

    private var progress: Double {
        Double(max(0, hp)) / Double(max(1, maximum))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 4) {
                Text(name.uppercased())
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                Spacer(minLength: 2)
                Text("\(hp)/\(maximum)")
                    .monospacedDigit()
            }
            .font(.system(size: 9, weight: .bold, design: .monospaced))
            .foregroundStyle(Color.white)
            PixelHealthBar(value: progress, color: color)
        }
        .frame(maxWidth: .infinity)
    }
}

@available(iOS 16.1, *)
struct HollowDiceLiveActivityView: View {
    let state: HollowDiceActivityAttributes.ContentState

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("HOLLOW DICE")
                        .font(.system(size: 9, weight: .bold, design: .monospaced))
                        .tracking(1.2)
                        .foregroundStyle(Color(red: 0.92, green: 0.73, blue: 0.4))
                    Text(phaseTitle(state.phase))
                        .font(.headline)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 1) {
                    Text("FLOOR")
                        .font(.system(size: 8, weight: .bold, design: .monospaced))
                        .foregroundStyle(.secondary)
                    Text(String(format: "%02d", state.floor))
                        .font(.title2.monospacedDigit())
                        .foregroundStyle(Color(red: 0.96, green: 0.78, blue: 0.46))
                }
            }

            PixelDungeonSceneView(state: state)

            HStack(spacing: 12) {
                LiveHealthView(
                    name: state.heroClass,
                    hp: state.heroHp,
                    maximum: state.heroMaxHp,
                    color: Color(red: 0.56, green: 0.86, blue: 0.58)
                )
                LiveHealthView(
                    name: state.enemyName,
                    hp: state.enemyHp,
                    maximum: state.enemyMaxHp,
                    color: Color(red: 0.9, green: 0.43, blue: 0.38)
                )
            }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
    }
}

@available(iOS 16.1, *)
struct HollowDiceActivityWidget: Widget {
    let kind = "HollowDiceActivity"

    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HollowDiceActivityAttributes.self) { context in
            HollowDiceLiveActivityView(state: context.state)
                .activityBackgroundTint(.black.opacity(0.96))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(spacing: 3) {
                        PixelArtSpriteView(
                            rows: heroSpriteRows(frame: context.state.walkFrame ?? 0),
                            palette: heroPalette(for: context.state.heroClass)
                        )
                        .id((context.state.walkFrame ?? 0) % 2)
                        .transition(.opacity)
                        .frame(width: 23, height: 30)
                        Text("\(context.state.heroHp) HP")
                            .font(.system(size: 9, weight: .bold, design: .monospaced))
                            .foregroundStyle(Color(red: 0.67, green: 0.91, blue: 0.67))
                    }
                    .animation(.easeInOut(duration: 0.35), value: context.state.walkFrame)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing, spacing: 3) {
                        Text("F\(context.state.floor)")
                            .font(.headline.monospacedDigit())
                            .foregroundStyle(Color(red: 0.96, green: 0.78, blue: 0.46))
                        Text(phaseTitle(context.state.phase).uppercased())
                            .font(.system(size: 8, weight: .bold, design: .monospaced))
                            .multilineTextAlignment(.trailing)
                    }
                }
                DynamicIslandExpandedRegion(.center) {
                    PixelDungeonSceneView(state: context.state, compact: true)
                        .frame(maxWidth: .infinity)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text(context.state.enemyName)
                            .font(.caption2)
                            .lineLimit(1)
                        Spacer()
                        Link(destination: URL(string: "HollowDice://pause")!) {
                            Label(
                                context.state.paused ? "Resume" : "Pause",
                                systemImage: context.state.paused ? "play.fill" : "pause.fill"
                            )
                        }
                        .font(.caption)
                    }
                }
            } compactLeading: {
                PixelArtSpriteView(
                    rows: heroSpriteRows(frame: context.state.walkFrame ?? 0),
                    palette: heroPalette(for: context.state.heroClass)
                )
                .id((context.state.walkFrame ?? 0) % 2)
                .transition(.opacity)
                .frame(width: 17, height: 21)
                .animation(.easeInOut(duration: 0.35), value: context.state.walkFrame)
            } compactTrailing: {
                Text("F\(context.state.floor)")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
            } minimal: {
                Text("\(context.state.heroHp)")
                    .font(.system(size: 11, weight: .bold, design: .monospaced))
                    .foregroundStyle(Color(red: 0.67, green: 0.91, blue: 0.67))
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

@available(iOS 16.1, *)
private func heroPalette(for heroClass: String) -> [Character: Color] {
    let name = heroClass.lowercased()
    let armor: Color
    if name.contains("amazon") {
        armor = Color(red: 0.19, green: 0.48, blue: 0.34)
    } else if name.contains("barbar") {
        armor = Color(red: 0.62, green: 0.27, blue: 0.19)
    } else if name.contains("necro") {
        armor = Color(red: 0.42, green: 0.3, blue: 0.62)
    } else {
        armor = Color(red: 0.28, green: 0.43, blue: 0.58)
    }
    return [
        "K": Color(red: 0.055, green: 0.055, blue: 0.09),
        "H": armor,
        "L": Color(red: 0.96, green: 0.77, blue: 0.38),
        "S": Color(red: 0.84, green: 0.57, blue: 0.4)
    ]
}

@available(iOS 16.1, *)
private func heroSpriteRows(frame: Int) -> [String] {
    var rows = [
        "....KKKK....",
        "...KHHHHK...",
        "..KHHHHHHK..",
        "..KSSLLSSK..",
        "..KSSSSSSK..",
        "...KHHHHK...",
        "..KHHHHHHK..",
        ".KHHHLLHHHK.",
        ".KHKHHHHKHK.",
        "...K....K...",
        "..KK....KK..",
        "...KK..KK..."
    ]
    if frame.isMultiple(of: 2) {
        rows[10] = ".KK......KK."
        rows[11] = "..KK....KK.."
    }
    return rows
}

@available(iOS 16.1, *)
private let enemySpriteRows = [
    "....KKKK....",
    "...KRRRRK...",
    "..KRRKKRRK..",
    "..KRKRRKRK..",
    "..KRRRRRRK..",
    "...KRRRRK...",
    "..KKRRRRKK..",
    ".KK..KK..KK."
]

@available(iOS 16.1, *)
private let bossSpriteRows = [
    "..G.K..K.G..",
    ".GKKKKKKKKG.",
    "..KRRRRRRK..",
    ".KRRRKKRRRK.",
    ".KRKRKKRKRK.",
    ".KRRRRRRRRK.",
    "..KRRRRRRK..",
    "...KKRRKK...",
    "..KK....KK..",
    ".KK......KK."
]

@main
struct HollowDiceWidgetBundle: WidgetBundle {
    var body: some Widget {
        if #available(iOS 16.1, *) {
            HollowDiceActivityWidget()
        }
    }
}
