import WidgetKit
import SwiftUI
import ActivityKit

@available(iOS 16.1, *)
struct HollowDiceLiveActivityView: View {
    let state: HollowDiceActivityAttributes.ContentState

    private var heroProgress: Double {
        Double(state.heroHp) / Double(max(state.heroMaxHp, 1))
    }

    private var enemyProgress: Double {
        Double(state.enemyHp) / Double(max(state.enemyMaxHp, 1))
    }

    private var phaseTitle: String {
        switch state.phase {
        case "boss": return "Boss encounter"
        case "legendary": return "Legendary gear"
        case "defeat": return "Run defeated"
        case "paused": return "Run paused"
        case "shop": return "Workshop"
        case "dice": return "Roll"
        case "combat": return "Combat"
        default: return "Exploring"
        }
    }

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text(state.heroClass)
                    .font(.headline)
                Text("\(state.heroHp)/\(state.heroMaxHp) HP")
                    .font(.caption)
                ProgressView(value: heroProgress)
                    .tint(.green)
            }
            Spacer()
            VStack(alignment: .trailing, spacing: 4) {
                Text(phaseTitle)
                    .font(.caption.bold())
                Text("F\(state.floor)")
                    .font(.headline)
            }
        }
        .padding(.horizontal)
    }
}

@available(iOS 16.1, *)
struct HollowDiceActivityWidget: Widget {
    let kind = "HollowDiceActivity"

    var body: some WidgetConfiguration {
        ActivityConfiguration(for: HollowDiceActivityAttributes.self) { context in
            VStack(spacing: 8) {
                HollowDiceLiveActivityView(state: context.state)
                HStack {
                    VStack(alignment: .leading) {
                        Text("Thteve")
                        Text(context.state.enemyName)
                            .font(.caption)
                    }
                    Spacer()
                    VStack(alignment: .trailing) {
                        Text("\(context.state.enemyHp)/\(context.state.enemyMaxHp) HP")
                            .font(.caption)
                        ProgressView(value: enemyProgress(context.state))
                            .tint(.red)
                    }
                }
                .padding(.horizontal)
                .padding(.bottom, 6)
            }
            .activityBackgroundTint(.black.opacity(0.9))
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading) {
                        Text(context.state.heroClass)
                            .font(.headline)
                        Text("\(context.state.heroHp)/\(context.state.heroMaxHp)")
                            .font(.caption)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing) {
                        Text("F\(context.state.floor)")
                            .font(.headline)
                        Text(phaseTitle(context.state))
                            .font(.caption)
                    }
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack {
                        Text("Thteve")
                            .font(.caption2)
                        Text(context.state.enemyName)
                            .font(.headline)
                        ProgressView(value: enemyProgress(context.state))
                            .tint(.red)
                        Text("\(context.state.enemyHp)/\(context.state.enemyMaxHp) HP")
                            .font(.caption2)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Link(destination: URL(string: "HollowDice://pause")!) {
                            Label(context.state.paused ? "Resume" : "Pause", systemImage: "pause.fill")
                        }
                        Spacer()
                        if context.state.potionAvailable {
                            Link(destination: URL(string: "HollowDice://potion")!) {
                                Label("Potion", systemImage: "cross.vial.fill")
                            }
                        } else {
                            Label("Potion unavailable", systemImage: "cross.vial")
                                .foregroundStyle(.secondary)
                        }
                    }
                    .font(.caption)
                }
            } compactLeading: {
                Text(context.state.heroClass.prefix(2))
            } compactTrailing: {
                Text("F\(context.state.floor)")
            } minimal: {
                Text("\(context.state.heroHp)")
            }
        }
    }

    private func enemyProgress(_ state: HollowDiceActivityAttributes.ContentState) -> Double {
        Double(state.enemyHp) / Double(max(state.enemyMaxHp, 1))
    }

    private func phaseTitle(_ state: HollowDiceActivityAttributes.ContentState) -> String {
        switch state.phase {
        case "boss": return "Boss"
        case "legendary": return "Legendary"
        case "defeat": return "Defeat"
        case "paused": return "Paused"
        case "shop": return "Workshop"
        case "dice": return "Roll"
        case "combat": return "Combat"
        default: return "Exploring"
        }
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
