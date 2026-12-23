import AVFoundation
import UIKit
import WebKit

final class MainController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let player = Player()
    private let net = Net()
    private var web: WKWebView!
    private var watching = false

    override var prefersStatusBarHidden: Bool { watching }
    override var prefersHomeIndicatorAutoHidden: Bool { watching }
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { watching ? .landscape : .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        player.view.backgroundColor = .black
        player.emit = { [weak self] id, kind, args in
            self?.web.evaluateJavaScript("window.__adi&&__adi(\(id),'\(kind)',\(args))")
        }
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(net, forURLScheme: "aditv")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        let u = c.userContentController
        u.add(self, name: "adi")
        u.addUserScript(WKUserScript(source: file("most.js"), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #if DEBUG
        // tylko w probach na symulatorze (GitHub Actions)
        if let js = ProcessInfo.processInfo.environment["ADITV_TEST"] {
            u.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        web = WKWebView(frame: .zero, configuration: c)
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = false
        web.navigationDelegate = self
        web.uiDelegate = self
        for v in [player.view, web as UIView] {
            v.frame = view.bounds
            v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.addSubview(v)
        }
        web.load(URLRequest(url: Net.start))
    }

    private func file(_ n: String) -> String {
        let f = Bundle.main.resourceURL!.appendingPathComponent("www/" + n)
        return (try? String(contentsOf: f, encoding: .utf8)) ?? ""
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        // ramka ze zwiastunem nie moze sterowac aplikacja
        guard m.frameInfo.isMainFrame, let b = m.body as? [String: Any], let c = b["c"] as? String else { return }
        func n(_ k: String) -> Int { (b[k] as? NSNumber)?.intValue ?? 0 }
        switch c {
        case "open":
            try? AVAudioSession.sharedInstance().setActive(true)
            player.open(id: n("id"), url: b["u"] as? String ?? "")
        case "stop": player.stop()
        case "play": player.play()
        case "pause": player.pause()
        case "seek": player.seek(n("t"))
        case "audio": player.audio(n("x"))
        case "sub": player.sub(n("x"))
        case "delay": player.delay(n("t"))
        case "look": player.setLook(z: n("z"), yellow: n("y") == 1)
        case "screen": screen(n("on") == 1)
        default: break
        }
    }

    /// Lista w pionie, film w poziomie. Ekran nie gasnie podczas ogladania.
    private func screen(_ on: Bool) {
        guard on != watching else { return }
        watching = on
        UIApplication.shared.isIdleTimerDisabled = on
        setNeedsStatusBarAppearanceUpdate()
        setNeedsUpdateOfHomeIndicatorAutoHidden()
        if #available(iOS 16.0, *) {
            setNeedsUpdateOfSupportedInterfaceOrientations()
            view.window?.windowScene?.requestGeometryUpdate(
                .iOS(interfaceOrientations: on ? .landscapeRight : .portrait)) { _ in }
        } else {
            UIDevice.current.setValue((on ? UIInterfaceOrientation.landscapeRight : .portrait).rawValue,
                                      forKey: "orientation")
            UIViewController.attemptRotationToDeviceOrientation()
        }
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        player.stop()
        screen(false)
        w.load(URLRequest(url: Net.start))
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction,
                 decisionHandler done: @escaping (WKNavigationActionPolicy) -> Void) {
        let main = a.targetFrame?.isMainFrame ?? true
        done(!main || a.request.url?.scheme == "aditv" ? .allow : .cancel)
    }
}
