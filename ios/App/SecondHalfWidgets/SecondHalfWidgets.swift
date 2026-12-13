import WidgetKit
import SwiftUI
#if canImport(ActivityKit)
import ActivityKit
#endif

private let shBlue = Color(red: 36 / 255, green: 72 / 255, blue: 1)
private let shInk = Color(red: 11 / 255, green: 13 / 255, blue: 18 / 255)
private let shLight = Color(red: 223 / 255, green: 227 / 255, blue: 239 / 255)

/// Big italic condensed numbers, close to the app's Barlow Condensed 900 italic.
private func bigNumber(_ size: CGFloat) -> Font {
    .system(size: size, weight: .black).width(.condensed).italic()
}
private let kicker = Font.system(size: 11, weight: .bold)

@main
struct SecondHalfWidgetBundle: WidgetBundle {
    var body: some Widget {
        StreakWidget()
        #if canImport(ActivityKit)
        TimerLiveActivity()
        #endif
    }
}

// MARK: - Home Screen widget: week streak and next session

struct SummaryEntry: TimelineEntry {
    let date: Date
    let summary: SecondHalfShared.Summary?
}

struct SummaryProvider: TimelineProvider {
    private let sample = SecondHalfShared.Summary(
        streak: 4, next: .init(title: "Leg day", day: "Thursday", mins: 40),
        week: ["done", "game", "done", "next", "rest", "game", "rest"])
    func placeholder(in context: Context) -> SummaryEntry { SummaryEntry(date: Date(), summary: sample) }
    func getSnapshot(in context: Context, completion: @escaping (SummaryEntry) -> Void) {
        completion(SummaryEntry(date: Date(), summary: SecondHalfShared.loadSummary() ?? sample))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<SummaryEntry>) -> Void) {
        // The app refreshes the widget whenever its plan changes; also check again after midnight.
        let tomorrow = Calendar.current.startOfDay(for: Date().addingTimeInterval(86_400))
        completion(Timeline(entries: [SummaryEntry(date: Date(), summary: SecondHalfShared.loadSummary())], policy: .after(tomorrow)))
    }
}

struct StreakWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SecondHalfStreak", provider: SummaryProvider()) { entry in
            StreakView(entry: entry)
        }
        .configurationDisplayName("Week streak")
        .description("Your week streak and next session.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct StreakView: View {
    @Environment(\.widgetFamily) private var family
    let entry: SummaryEntry

    var body: some View {
        let s = entry.summary
        Group {
            if family == .systemMedium {
                HStack(alignment: .top, spacing: 18) {
                    streak(s).frame(width: 110, alignment: .leading)
                    VStack(alignment: .leading, spacing: 0) {
                        Text("NEXT SESSION").font(kicker).tracking(1.4).foregroundStyle(shBlue)
                        Text((s?.next?.title ?? "Open Second Half").uppercased())
                            .font(bigNumber(24)).lineLimit(1).minimumScaleFactor(0.7).padding(.top, 6)
                        if let n = s?.next {
                            Text("\(n.day), \(n.mins) min").font(.system(size: 14)).foregroundStyle(.secondary)
                        }
                        Spacer(minLength: 8)
                        weekDots(s?.week ?? [])
                    }
                }
            } else {
                VStack(alignment: .leading, spacing: 0) {
                    streak(s)
                    Spacer(minLength: 6)
                    if let n = s?.next {
                        Text("NEXT").font(.system(size: 10, weight: .bold)).tracking(1.4).foregroundStyle(shBlue)
                        Text(n.day == "Today" ? "\(n.title) today" : "\(n.title) on \(n.day)")
                            .font(.system(size: 13)).lineLimit(2)
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .containerBackground(.background, for: .widget)
    }

    private func streak(_ s: SecondHalfShared.Summary?) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("WEEK STREAK").font(kicker).tracking(1.4).foregroundStyle(shBlue)
            Spacer(minLength: 4)
            Text("\(s?.streak ?? 0)").font(bigNumber(58))
            Text((s?.streak ?? 0) == 1 ? "week in a row" : "weeks in a row").font(.system(size: 14)).foregroundStyle(.secondary)
        }
    }

    private func weekDots(_ week: [String]) -> some View {
        let days = ["M", "T", "W", "T", "F", "S", "S"]
        return HStack {
            ForEach(0..<7, id: \.self) { i in
                let st = i < week.count ? week[i] : "rest"
                VStack(spacing: 4) {
                    Text(days[i]).font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
                    ZStack {
                        if st == "next" {
                            Circle().strokeBorder(shBlue, lineWidth: 2)
                        } else {
                            Circle().fill(st == "done" ? shBlue : st == "game" ? Color.primary : shLight)
                        }
                    }
                    .frame(width: 20, height: 20)
                }
                if i < 6 { Spacer(minLength: 0) }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("This week: \(week.filter { $0 == "done" }.count) sessions done")
    }
}

// MARK: - Live Activity: Lock Screen and Dynamic Island (option B, calm blue)

#if canImport(ActivityKit)
struct TimerLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SecondHalfTimerAttributes.self) { context in
            LockScreenTimer(context: context)
                .activityBackgroundTint(shBlue)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.attributes.title.uppercased()).font(kicker).tracking(1.4)
                        .foregroundStyle(Color(red: 0.62, green: 0.70, blue: 1)).lineLimit(1).padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.short).font(kicker).foregroundStyle(Color(red: 0.62, green: 0.70, blue: 1)).padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(alignment: .lastTextBaseline) {
                        countdown(context, size: 52).foregroundStyle(.white)
                        Spacer(minLength: 12)
                        Text(context.state.sub).font(.system(size: 14)).foregroundStyle(Color(white: 0.8))
                            .multilineTextAlignment(.trailing).lineLimit(2)
                    }
                    .padding(.horizontal, 6)
                }
            } compactLeading: {
                Text(context.state.short).font(.system(size: 13, weight: .semibold)).padding(.leading, 2)
            } compactTrailing: {
                countdown(context, size: 20).foregroundStyle(Color(red: 0.49, green: 0.59, blue: 1)).frame(maxWidth: 52)
            } minimal: {
                countdown(context, size: 14).foregroundStyle(Color(red: 0.49, green: 0.59, blue: 1))
            }
        }
    }
}

@ViewBuilder
private func countdown(_ context: ActivityViewContext<SecondHalfTimerAttributes>, size: CGFloat) -> some View {
    // start...end, not Date()...end: Date() can pass end between the check and the range, and a
    // range whose start is after its end crashes the widget. The plugin only sends end > start.
    if context.isStale || context.state.end <= Date() || context.state.end <= context.state.start {
        Text("0:00").font(bigNumber(size))
    } else {
        Text(timerInterval: context.state.start...context.state.end, countsDown: true)
            .font(bigNumber(size)).monospacedDigit().multilineTextAlignment(.leading)
    }
}

struct LockScreenTimer: View {
    let context: ActivityViewContext<SecondHalfTimerAttributes>
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(context.state.kick.uppercased()).font(kicker).tracking(1.4).foregroundStyle(Color(red: 0.81, green: 0.85, blue: 1))
            HStack(alignment: .center) {
                countdown(context, size: 76)
                Spacer(minLength: 16)
                Text(context.isStale ? "Open Second Half to carry on" : context.state.sub)
                    .font(.system(size: 15)).foregroundStyle(Color(red: 0.90, green: 0.92, blue: 1))
                    .multilineTextAlignment(.trailing).lineLimit(2)
            }
            .padding(.vertical, 10)
            ProgressView(timerInterval: context.state.start...max(context.state.start, context.state.end), countsDown: false) {
                EmptyView()
            } currentValueLabel: {
                EmptyView()
            }
            .tint(.white)
        }
        .foregroundStyle(.white)
        .padding(18)
    }
}
#endif
