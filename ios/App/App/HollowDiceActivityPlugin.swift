import UIKit
import Foundation
import ActivityKit
import Capacitor

@objc(HollowDiceActivityPlugin)
public class HollowDiceActivityPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HollowDiceActivityPlugin"
    public let jsName = "HollowDiceActivity"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setScreenAwake", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "end", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise)
    ]

    private var wantsScreen = false

    @objc public func setScreenAwake(_ call: CAPPluginCall) {
        let active = call.getBool("active") ?? false
        DispatchQueue.main.async {
            self.wantsScreen = active
            UIApplication.shared.isIdleTimerDisabled = active && UIApplication.shared.applicationState == .active
            call.resolve()
        }
    }

    @objc private func screenStateChanged(_ notification: Notification) {
        UIApplication.shared.isIdleTimerDisabled = wantsScreen && notification.name == UIApplication.didBecomeActiveNotification
    }

    @objc override public func load() {
        for event in [UIApplication.didBecomeActiveNotification, UIApplication.willResignActiveNotification] {
            NotificationCenter.default.addObserver(self, selector: #selector(screenStateChanged(_:)), name: event, object: nil)
        }
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(activityAction(_:)),
            name: NSNotification.Name("HollowDiceActivityAction"),
            object: nil
        )
    }

    @available(iOS 16.1, *)
    private func contentState(from call: CAPPluginCall) -> HollowDiceActivityAttributes.ContentState? {
        guard let heroClass = call.getString("heroClass"),
              let enemyName = call.getString("enemyName"),
              let phase = call.getString("phase") else {
            call.reject("Missing Live Activity state.")
            return nil
        }
        return HollowDiceActivityAttributes.ContentState(
            heroClass: heroClass,
            heroHp: call.getInt("heroHp") ?? 0,
            heroMaxHp: max(1, call.getInt("heroMaxHp") ?? 1),
            enemyName: enemyName,
            enemyHp: call.getInt("enemyHp") ?? 0,
            enemyMaxHp: max(1, call.getInt("enemyMaxHp") ?? 1),
            floor: call.getInt("floor") ?? 1,
            phase: phase,
            walkFrame: call.getInt("walkFrame"),
            petID: call.getString("petID"),
            isBoss: call.getBool("isBoss"),
            paused: call.getBool("paused") ?? false,
            potionAvailable: call.getBool("potionAvailable") ?? false
        )
    }

    @available(iOS 16.2, *)
    private var currentActivity: Activity<HollowDiceActivityAttributes>? {
        Activity<HollowDiceActivityAttributes>.activities.first {
            $0.activityState == .active || $0.activityState == .stale
        }
    }

    @objc func start(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["started": false, "supported": false])
            return
        }
        guard let state = contentState(from: call) else { return }
        let authorization = ActivityAuthorizationInfo()
        guard authorization.areActivitiesEnabled else {
            call.resolve(["started": false, "supported": false])
            return
        }
        let attributes = HollowDiceActivityAttributes(runName: "Hollow Dice")
        Task {
            do {
                if let activity = self.currentActivity {
                    await activity.update(ActivityContent(state: state, staleDate: nil))
                    call.resolve(["started": true, "supported": true, "id": activity.id])
                    return
                }
                let activity = try Activity.request(
                    attributes: attributes,
                    content: .init(state: state, staleDate: nil),
                    pushType: nil
                )
                call.resolve(["started": true, "supported": true, "id": activity.id])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["updated": false])
            return
        }
        guard let state = contentState(from: call) else { return }
        Task {
            if let activity = self.currentActivity {
                await activity.update(ActivityContent(state: state, staleDate: nil))
                call.resolve(["updated": true])
            } else {
                call.resolve(["updated": false])
            }
        }
    }

    @objc func end(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["ended": false])
            return
        }
        Task {
            for activity in Activity<HollowDiceActivityAttributes>.activities {
                await activity.end(
                    ActivityContent(state: activity.content.state, staleDate: nil),
                    dismissalPolicy: .immediate
                )
            }
            call.resolve(["ended": true])
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        guard #available(iOS 16.2, *) else {
            call.resolve(["supported": false, "enabled": false, "version": version])
            return
        }
        let authorization = ActivityAuthorizationInfo()
        call.resolve([
            "supported": true,
            "version": version,
            "enabled": authorization.areActivitiesEnabled,
            "active": self.currentActivity != nil
        ])
    }

    @objc private func activityAction(_ notification: Notification) {
        guard let action = notification.object as? String else { return }
        notifyListeners("activityAction", data: ["action": action])
    }
}

class HollowDiceBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(HollowDiceActivityPlugin())
        bridge?.registerPluginInstance(HollowDiceHapticsPlugin())
    }
}
