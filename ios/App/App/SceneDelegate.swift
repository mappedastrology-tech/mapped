import UIKit
import Capacitor
import StoreKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = MappedBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

/// The Capacitor bridge, plus Mapped's own native plugins.
///
/// Local plugins are registered here rather than shipped as an npm package,
/// because there is only one and it is a few lines long. It lives in this file
/// so the Xcode project needs no new file reference.
class MappedBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(StorefrontPlugin())
    }
}

/// Tells the web app which App Store storefront this install belongs to.
///
/// Apple lets an app link out to its own checkout only on the United States
/// storefront (App Review Guideline 3.1.1(a)). The storefront follows the
/// person's Apple account country, not where the phone is, and only StoreKit
/// knows it. The web side (src/lib/checkoutAvailability.ts) calls
/// `Storefront.getCountry()` and hides every Stripe button unless this
/// returns "USA".
///
/// Resolves `{ countryCode: "USA" }` (ISO 3166-1 alpha-3), or `{}` when
/// StoreKit has no storefront, which the web side treats as "don't sell".
@objc(StorefrontPlugin)
public class StorefrontPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorefrontPlugin"
    public let jsName = "Storefront"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getCountry", returnType: CAPPluginReturnPromise)
    ]

    @objc func getCountry(_ call: CAPPluginCall) {
        Task {
            if let storefront = await Storefront.current {
                call.resolve(["countryCode": storefront.countryCode])
            } else {
                call.resolve([:])
            }
        }
    }
}
