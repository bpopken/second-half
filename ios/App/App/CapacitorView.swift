import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SecondHalfViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Native polish for the web view (no rubber-band bounce, no link previews) plus the app's own Apple Health and Live Activity plugins.
class SecondHalfViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.scrollView.bounces = false
        webView?.allowsLinkPreview = false
        bridge?.registerPluginInstance(SecondHalfHealthPlugin())
        bridge?.registerPluginInstance(SecondHalfActivityPlugin())
    }
}
