import Foundation
import WebKit

/// aditv://localhost/... oddaje pliki aplikacji, a /__net?u=... przekazuje polaczenia do serwera IPTV i TMDB.
final class Net: NSObject, WKURLSchemeHandler, URLSessionDataDelegate {
    static let start = URL(string: "aditv://localhost/index.html")!
    private var tasks: [Int: WKURLSchemeTask] = [:]
    private lazy var session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 90
        return URLSession(configuration: c, delegate: self, delegateQueue: .main)
    }()

    func webView(_ v: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url,
              let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
            return task.didFailWithError(URLError(.badURL))
        }
        if parts.path == "/__net" {
            guard let s = parts.queryItems?.first(where: { $0.name == "u" })?.value,
                  let to = URL(string: s), ["http", "https"].contains(to.scheme?.lowercased() ?? "") else {
                return task.didFailWithError(URLError(.badURL))
            }
            var r = URLRequest(url: to)
            r.cachePolicy = .reloadIgnoringLocalCacheData
            let t = session.dataTask(with: r)
            tasks[t.taskIdentifier] = task
            t.resume()
            return
        }
        let root = Bundle.main.resourceURL!.appendingPathComponent("www").standardizedFileURL
        let f = root.appendingPathComponent(parts.path).standardizedFileURL
        guard f.path.hasPrefix(root.path + "/"), let d = try? Data(contentsOf: f) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let mime = ["html": "text/html", "js": "text/javascript", "css": "text/css", "png": "image/png"][f.pathExtension]
            ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": mime + "; charset=utf-8",
                                                       "Cache-Control": "no-store"])!)
        task.didReceive(d)
        task.didFinish()
    }

    func webView(_ v: WKWebView, stop task: WKURLSchemeTask) {
        guard let id = tasks.first(where: { $0.value === task })?.key else { return }
        tasks[id] = nil
        session.getAllTasks { l in l.first { $0.taskIdentifier == id }?.cancel() }
    }

    func urlSession(_ s: URLSession, dataTask t: URLSessionDataTask, didReceive r: URLResponse,
                    completionHandler done: @escaping (URLSession.ResponseDisposition) -> Void) {
        guard let task = tasks[t.taskIdentifier], let u = task.request.url else { return done(.cancel) }
        let h = r as? HTTPURLResponse
        task.didReceive(HTTPURLResponse(url: u, statusCode: h?.statusCode ?? 200, httpVersion: "HTTP/1.1",
                                        headerFields: ["Content-Type": r.mimeType ?? "text/plain",
                                                       "Cache-Control": "no-store"])!)
        done(.allow)
    }

    func urlSession(_ s: URLSession, dataTask t: URLSessionDataTask, didReceive d: Data) {
        tasks[t.taskIdentifier]?.didReceive(d)
    }

    func urlSession(_ s: URLSession, task t: URLSessionTask, didCompleteWithError e: Error?) {
        guard let task = tasks.removeValue(forKey: t.taskIdentifier) else { return }
        if let e = e { task.didFailWithError(e) } else { task.didFinish() }
    }
}
