import Foundation
import Capacitor
import HealthKit

/// Saves finished Second Half training sessions to Apple Health as Soccer workouts.
/// Health data stays on the phone: nothing here is sent anywhere.
/// Calories are an estimate: (MET - 1) x latest body mass in kg x hours. No body mass in Health means no calories are written.
@objc(SecondHalfHealthPlugin)
public class SecondHalfHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SecondHalfHealthPlugin"
    public let jsName = "SecondHalfHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAuthorization", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveSoccerWorkout", returnType: CAPPluginReturnPromise)
    ]
    private let store = HKHealthStore()

    private var canSave: Bool {
        store.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized
    }

    @objc func isAvailable(_ call: CAPPluginCall) {
        call.resolve(["available": HKHealthStore.isHealthDataAvailable(), "authorized": HKHealthStore.isHealthDataAvailable() && canSave])
    }

    @objc func requestAuthorization(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.resolve(["granted": false])
            return
        }
        let share: Set<HKSampleType> = [HKObjectType.workoutType(), HKQuantityType(.activeEnergyBurned)]
        let read: Set<HKObjectType> = [HKQuantityType(.bodyMass)]
        store.requestAuthorization(toShare: share, read: read) { _, error in
            if let error = error {
                call.reject(error.localizedDescription)
                return
            }
            call.resolve(["granted": self.canSave])
        }
    }

    @objc func saveSoccerWorkout(_ call: CAPPluginCall) {
        guard let startMs = call.getDouble("start"), let endMs = call.getDouble("end"), endMs > startMs else {
            call.reject("start and end are required")
            return
        }
        guard HKHealthStore.isHealthDataAvailable(), canSave else {
            call.reject("Apple Health access is off", "DENIED")
            return
        }
        let start = Date(timeIntervalSince1970: startMs / 1000)
        let end = Date(timeIntervalSince1970: endMs / 1000)
        let met = call.getDouble("met") ?? 0

        latestBodyMassKg { kg in
            let config = HKWorkoutConfiguration()
            config.activityType = .soccer
            config.locationType = .unknown
            let builder = HKWorkoutBuilder(healthStore: self.store, configuration: config, device: .local())
            builder.beginCollection(withStart: start) { ok, error in
                guard ok else {
                    call.reject(error?.localizedDescription ?? "Could not start the workout")
                    return
                }
                var kcal: Double?
                var samples: [HKSample] = []
                if let kg = kg, met > 1 {
                    let value = ((met - 1) * kg * end.timeIntervalSince(start) / 3600 * 10).rounded() / 10
                    kcal = value
                    samples.append(HKQuantitySample(
                        type: HKQuantityType(.activeEnergyBurned),
                        quantity: HKQuantity(unit: .kilocalorie(), doubleValue: value),
                        start: start, end: end,
                        metadata: ["SecondHalfEstimate": "MET \(met), body mass from Health"]))
                }
                let finish = {
                    builder.endCollection(withEnd: end) { ok, error in
                        guard ok else {
                            call.reject(error?.localizedDescription ?? "Could not end the workout")
                            return
                        }
                        builder.finishWorkout { workout, error in
                            if let error = error {
                                call.reject(error.localizedDescription)
                                return
                            }
                            var result: JSObject = ["saved": workout != nil]
                            if let kcal = kcal { result["kcal"] = kcal }
                            call.resolve(result)
                        }
                    }
                }
                if samples.isEmpty {
                    finish()
                } else {
                    builder.add(samples) { _, _ in finish() }
                }
            }
        }
    }

    private func latestBodyMassKg(_ done: @escaping (Double?) -> Void) {
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierEndDate, ascending: false)
        let query = HKSampleQuery(sampleType: HKQuantityType(.bodyMass), predicate: nil, limit: 1, sortDescriptors: [sort]) { _, samples, _ in
            let sample = samples?.first as? HKQuantitySample
            done(sample?.quantity.doubleValue(for: .gramUnit(with: .kilo)))
        }
        store.execute(query)
    }
}
