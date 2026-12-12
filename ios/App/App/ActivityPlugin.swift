import Foundation
import Capacitor
import WidgetKit
#if canImport(ActivityKit)
import ActivityKit
#endif

/// Live Activity timer, Home Screen widget data and Siri actions for Second Half.
@objc(SecondHalfActivityPlugin)
public class SecondHalfActivityPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SecondHalfActivityPlugin"
    public let jsName = "SecondHalfActivity"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "timer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "endTimer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSummary", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consumeAction", returnType: CAPPluginReturnPromise)
    ]

    /// Start or update the Lock Screen timer for the current phase.
    @objc func timer(_ call: CAPPluginCall) {
        guard let startMs = call.getDouble("start"), let endMs = call.getDouble("end"), endMs > startMs else {
            call.reject("start and end are required")
            return
        }
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                call.resolve(["shown": false])
                return
            }
            let end = Date(timeIntervalSince1970: endMs / 1000)
            let state = SecondHalfTimerAttributes.ContentState(
                kick: call.getString("kick") ?? "",
                short: call.getString("short") ?? "",
                sub: call.getString("sub") ?? "",
                start: Date(timeIntervalSince1970: startMs / 1000),
                end: end)
            let content = ActivityContent(state: state, staleDate: end)
            let title = call.getString("title") ?? "Second Half"
            Task {
                if let current = Activity<SecondHalfTimerAttributes>.activities.first, current.attributes.title == title {
                    await current.update(content)
                } else {
                    for old in Activity<SecondHalfTimerAttributes>.activities {
                        await old.end(nil, dismissalPolicy: .immediate)
                    }
                    _ = try? Activity.request(attributes: SecondHalfTimerAttributes(title: title), content: content, pushType: nil)
                }
                call.resolve(["shown": true])
            }
            return
        }
        #endif
        call.resolve(["shown": false])
    }

    @objc func endTimer(_ call: CAPPluginCall) {
        #if canImport(ActivityKit)
        if #available(iOS 16.2, *) {
            Task {
                for activity in Activity<SecondHalfTimerAttributes>.activities {
                    await activity.end(nil, dismissalPolicy: .immediate)
                }
                call.resolve()
            }
            return
        }
        #endif
        call.resolve()
    }

    /// Save the widget summary (JSON string) to the App Group and refresh the widget.
    @objc func setSummary(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else {
            call.reject("json is required")
            return
        }
        SecondHalfShared.defaults?.set(json, forKey: SecondHalfShared.summaryKey)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    /// A Siri or Shortcuts action waiting for the app ("start" or "log"), removed once read.
    @objc func consumeAction(_ call: CAPPluginCall) {
        let d = SecondHalfShared.defaults
        let action = d?.string(forKey: SecondHalfShared.actionKey) ?? ""
        d?.removeObject(forKey: SecondHalfShared.actionKey)
        call.resolve(["action": action])
    }
}
