import ActivityKit

@available(iOS 16.1, *)
struct HollowDiceActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var heroClass: String
        var heroHp: Int
        var heroMaxHp: Int
        var enemyName: String
        var enemyHp: Int
        var enemyMaxHp: Int
        var floor: Int
        var phase: String
        var walkFrame: Int?
        var petID: String?
        var isBoss: Bool?
        var paused: Bool
        var potionAvailable: Bool
    }

    var runName: String
}
