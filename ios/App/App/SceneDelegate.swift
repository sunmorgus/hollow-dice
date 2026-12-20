import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = HollowDiceBridgeViewController()
        window?.makeKeyAndVisible()

        if let action = connectionOptions.urlContexts.first?.url.host {
            NotificationCenter.default.post(
                name: NSNotification.Name("HollowDiceActivityAction"),
                object: action
            )
        }
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let action = URLContexts.first?.url.host {
            NotificationCenter.default.post(
                name: NSNotification.Name("HollowDiceActivityAction"),
                object: action
            )
        }
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
