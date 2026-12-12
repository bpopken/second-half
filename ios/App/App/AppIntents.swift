import AppIntents
import Foundation

/// "Start my workout in Second Half": opens today's workout in gym mode.
struct StartWorkoutIntent: AppIntent {
    static var title: LocalizedStringResource = "Start my workout"
    static var description = IntentDescription("Opens today's Second Half workout.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        SecondHalfShared.defaults?.set("start", forKey: SecondHalfShared.actionKey)
        return .result()
    }
}

/// "Log my session in Second Half": marks today's session done, like Done with my plan.
struct LogSessionIntent: AppIntent {
    static var title: LocalizedStringResource = "Log my session"
    static var description = IntentDescription("Marks today's Second Half session as done.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        SecondHalfShared.defaults?.set("log", forKey: SecondHalfShared.actionKey)
        return .result()
    }
}

/// "What's my streak in Second Half?": Siri answers without opening the app.
struct StreakIntent: AppIntent {
    static var title: LocalizedStringResource = "Check my streak"
    static var description = IntentDescription("Says your Second Half week streak and next session.")

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let s = SecondHalfShared.loadSummary() else {
            return .result(dialog: "Open Second Half once, then ask me again.")
        }
        let weeks = s.streak == 1 ? "1 week in a row." : "\(s.streak) weeks in a row."
        if let n = s.next {
            let when = n.day == "Today" ? "today" : n.day == "Tomorrow" ? "tomorrow" : "on " + n.day
            return .result(dialog: "\(weeks) Next up: \(n.title.lowercased()) \(when).")
        }
        return .result(dialog: "\(weeks)")
    }
}

struct SecondHalfShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartWorkoutIntent(),
                    phrases: ["Start my workout in \(.applicationName)", "Start \(.applicationName)"])
        AppShortcut(intent: LogSessionIntent(),
                    phrases: ["Log my session in \(.applicationName)"])
        AppShortcut(intent: StreakIntent(),
                    phrases: ["What's my streak in \(.applicationName)", "Check my streak in \(.applicationName)"])
    }
}
