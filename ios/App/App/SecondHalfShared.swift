import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

/// Shared between the app and the SecondHalfWidgets extension (compiled into both targets).
enum SecondHalfShared {
    static let appGroup = "group.com.bpopken.secondhalf"
    static let summaryKey = "summary"
    static let actionKey = "pendingAction"

    static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }

    /// What the Home Screen widget and Siri show. Written by the app, read by the widget and intents. No health data.
    struct Summary: Codable {
        struct Next: Codable { var title: String; var day: String; var mins: Int }
        var streak: Int
        var next: Next?
        /// Monday to Sunday: "done", "game", "next" or "rest"
        var week: [String]
    }

    static func loadSummary() -> Summary? {
        guard let s = defaults?.string(forKey: summaryKey), let data = s.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(Summary.self, from: data)
    }
}

#if canImport(ActivityKit)
/// The Lock Screen and Dynamic Island timer (Ben's pick B: calm blue, one big number).
@available(iOS 16.1, *)
struct SecondHalfTimerAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        /// Small blue kicker, for example "Rest · Rep 4 of 6 next"
        var kick: String
        /// Very short label for the compact Dynamic Island, for example "R3/8" or "Rest"
        var short: String
        /// One line of guidance, for example "Walk back to the start"
        var sub: String
        var start: Date
        var end: Date
    }
    /// Exercise name
    var title: String
}
#endif
