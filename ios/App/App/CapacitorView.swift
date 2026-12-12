import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SecondHalfViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Native polish for the web view: no rubber-band bounce at the edges, no link previews on long press.
class SecondHalfViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        webView?.scrollView.bounces = false
        webView?.allowsLinkPreview = false
    }
}
