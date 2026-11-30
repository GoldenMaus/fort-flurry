import UIKit
import Capacitor

/// The small native help the game asks for, reached from public/js/native.js. Every method is
/// optional to the game: the website runs the same code with no plugin at all.
@objc(FortFlurryPlugin)
public class FortFlurryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FortFlurryPlugin"
    public let jsName = "FortFlurry"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setPlayState", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        // Control Center, a call or Siri make the app inactive without hiding the page, so the game
        // hears it here and pauses a solo match (pauseSoloInApp in public/js/main.js).
        NotificationCenter.default.addObserver(self, selector: #selector(willDeactivate), name: UIScene.willDeactivateNotification, object: nil)
    }

    @objc private func willDeactivate() {
        bridge?.triggerWindowJSEvent(eventName: "ffinactive")
    }

    /// {awake, match}: awake keeps the screen on (the whole time the player is in a room, since a
    /// host's sleeping phone ends the game for everyone); match holds the edge gestures.
    @objc func setPlayState(_ call: CAPPluginCall) {
        let awake = call.getBool("awake") ?? false
        let match = call.getBool("match") ?? false
        DispatchQueue.main.async { [weak self] in
            UIApplication.shared.isIdleTimerDisabled = awake
            (self?.bridge?.viewController as? GameViewController)?.inMatch = match
            call.resolve()
        }
    }
}
