import UIKit
import Capacitor

/// Fort Flurry's bridge view controller. During a match a swipe from the top or bottom edge needs a
/// second swipe, so a thumb on a stick can't leave the game by accident, and an iPhone turns to
/// landscape even with Portrait Orientation Lock on. In the menus the system gestures and rotation
/// behave as usual. (Capacitor's SystemBars plugin fades the home indicator in a match: see
/// setPlayState in public/js/native.js. The status bar is hidden by Info.plist.)
class GameViewController: CAPBridgeViewController {
    /// Set by FortFlurryPlugin.setPlayState.
    var inMatch = false {
        didSet {
            guard inMatch != oldValue else { return }
            setNeedsUpdateOfScreenEdgesDeferringSystemGestures()
            setNeedsUpdateOfSupportedInterfaceOrientations()
        }
    }

    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { inMatch ? [.top, .bottom] : [] }

    // Matches are made for a phone held sideways (the twin sticks sit under both thumbs). An iPad and
    // every menu keep the orientations in Info.plist.
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        inMatch && traitCollection.userInterfaceIdiom == .phone ? .landscape : super.supportedInterfaceOrientations
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(FortFlurryPlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        // A long press on a button must not open a link preview.
        webView?.allowsLinkPreview = false
    }
}
