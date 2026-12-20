import UIKit
import Capacitor

@objc(HollowDiceHapticsPlugin)
public class HollowDiceHapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HollowDiceHapticsPlugin"
    public let jsName = "HollowDiceHaptics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "notification", returnType: CAPPluginReturnPromise)
    ]

    @objc func impact(_ call: CAPPluginCall) {
        let style: UIImpactFeedbackGenerator.FeedbackStyle
        switch call.getString("style") ?? "" {
        case "light": style = .light
        case "medium": style = .medium
        case "heavy": style = .heavy
        case "soft": style = .soft
        case "rigid": style = .rigid
        default:
            call.reject("Unsupported haptic impact style.")
            return
        }

        DispatchQueue.main.async {
            if UIApplication.shared.applicationState == .active {
                let generator = UIImpactFeedbackGenerator(style: style)
                generator.prepare()
                generator.impactOccurred()
            }
            call.resolve()
        }
    }

    @objc func notification(_ call: CAPPluginCall) {
        let type: UINotificationFeedbackGenerator.FeedbackType
        switch call.getString("type") ?? "" {
        case "success": type = .success
        case "warning": type = .warning
        case "error": type = .error
        default:
            call.reject("Unsupported haptic notification type.")
            return
        }

        DispatchQueue.main.async {
            if UIApplication.shared.applicationState == .active {
                let generator = UINotificationFeedbackGenerator()
                generator.prepare()
                generator.notificationOccurred(type)
            }
            call.resolve()
        }
    }
}
