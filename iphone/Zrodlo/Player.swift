import MobileVLCKit
import UIKit

/// VLC pod przezroczysta strona. Polecenia przychodza z most.js, zdarzenia wracaja przez `emit`.
final class Player: NSObject, VLCMediaPlayerDelegate {
    let view = UIView()
    var emit: ((Int, String, String) -> Void)?
    private var vlc: VLCMediaPlayer?
    private var id = 0
    private var look = (z: 1, yellow: false)
    private var lastTracks = ""
    private var lastTime = -1

    func open(id: Int, url: String) {
        stop()
        self.id = id
        guard let u = URL(string: url) else { return emit?(id, "error", "0") ?? () }
        let m = VLCMedia(url: u)
        m.addOption(":network-caching=1500")
        m.addOption(":http-reconnect")
        let p = VLCMediaPlayer()
        p.delegate = self
        p.drawable = view
        p.media = m
        vlc = p
        applyLook()
        p.play()
    }

    func stop() {
        guard let p = vlc else { return }
        vlc = nil
        lastTracks = ""
        lastTime = -1
        p.delegate = nil
        p.stop()
        p.drawable = nil
    }

    func play() { if let p = vlc, !p.isPlaying { p.play() } }
    func pause() { if let p = vlc, p.isPlaying { p.pause() } }
    func seek(_ ms: Int) { vlc?.time = VLCTime(int: Int32(clamping: ms)) }
    func audio(_ x: Int) { vlc?.currentAudioTrackIndex = Int32(clamping: x); tracks() }
    func sub(_ x: Int) { vlc?.currentVideoSubTitleIndex = Int32(clamping: x) }
    func delay(_ ms: Int) { vlc?.currentVideoSubTitleDelay = ms * 1000 }

    func setLook(z: Int, yellow: Bool) { look = (z, yellow); applyLook() }

    /// VLCKit 3 ma te ustawienia, ale nie w publicznych naglowkach. Bez nich zostaje wyglad domyslny.
    private func applyLook() {
        guard let p = vlc else { return }
        let size = [20, 16, 13, 10][min(3, max(0, look.z))]
        for (name, v) in [("setTextRendererFontSize:", size),
                          ("setTextRendererFontColor:", look.yellow ? 0xFFE04A : 0xFFFFFF)] {
            let s = NSSelectorFromString(name)
            if p.responds(to: s) { p.perform(s, with: NSNumber(value: v)) }
        }
    }

    private func onMain(_ from: Notification, _ f: @escaping (VLCMediaPlayer) -> Void) {
        let src = from.object as? VLCMediaPlayer
        let run = { [weak self] in
            guard let p = self?.vlc, src == nil || src === p else { return }
            f(p)
        }
        if Thread.isMainThread { run() } else { DispatchQueue.main.async(execute: run) }
    }

    func mediaPlayerTimeChanged(_ n: Notification) {
        onMain(n) { [self] p in
            let t = Int(p.time.intValue)
            if t / 1000 != lastTime / 1000 { tracks() }
            lastTime = t
            emit?(id, "time", "\(t),\(Int(p.media?.length.intValue ?? 0))")
        }
    }

    func mediaPlayerStateChanged(_ n: Notification) {
        onMain(n) { [self] p in
            switch p.state {
            case .ended, .stopped: emit?(id, "end", "0")
            case .error: emit?(id, "error", "0")
            default: tracks()
            }
        }
    }

    private func fourCC(_ v: Any?) -> String {
        guard let n = (v as? NSNumber)?.uint32Value else { return "" }
        let b = (0..<4).map { UInt8(truncatingIfNeeded: n >> (8 * $0)) }.filter { $0 > 32 && $0 < 127 }
        return String(decoding: b, as: UTF8.self)
    }

    /// Lista sciezek w ksztalcie, ktory zna app.js: {index,type,extra_info}
    private func tracks() {
        guard let p = vlc else { return }
        var info: [Int: [String: Any]] = [:]
        var video: [[String: Any]] = []
        for case let t as [String: Any] in p.media?.tracksInformation ?? [] {
            let type = t[VLCMediaTracksInformationType] as? String
            if type == VLCMediaTracksInformationTypeVideo {
                video.append(["index": 0, "type": "VIDEO", "extra_info": [
                    "Width": t[VLCMediaTracksInformationVideoWidth] ?? 0,
                    "Height": t[VLCMediaTracksInformationVideoHeight] ?? 0,
                    "fourCC": fourCC(t[VLCMediaTracksInformationCodec])]])
            } else if let i = (t[VLCMediaTracksInformationId] as? NSNumber)?.intValue { info[i] = t }
        }
        func list(_ ids: [Any]?, _ names: [Any]?, _ type: String) -> [[String: Any]] {
            var out: [[String: Any]] = []
            for (k, x) in (ids ?? []).enumerated() {
                guard let i = (x as? NSNumber)?.intValue, i >= 0 else { continue }
                let t = info[i] ?? [:]
                let name = k < (names?.count ?? 0) ? names?[k] as? String ?? "" : ""
                out.append(["index": i, "type": type, "extra_info": [
                    "track_lang": t[VLCMediaTracksInformationLanguage] as? String ?? lang(name),
                    "channels": t[VLCMediaTracksInformationAudioChannelsNumber] ?? 0,
                    "fourCC": fourCC(t[VLCMediaTracksInformationCodec])]])
            }
            return out
        }
        let a = list(p.audioTrackIndexes, p.audioTrackNames, "AUDIO")
        let s = list(p.videoSubTitlesIndexes, p.videoSubTitlesNames, "TEXT")
        let cur = video + a.filter { $0["index"] as? Int == Int(p.currentAudioTrackIndex) }
        guard let d = try? JSONSerialization.data(withJSONObject: ["all": a + s, "cur": cur], options: .sortedKeys),
              let j = String(data: d, encoding: .utf8), j != lastTracks else { return }
        lastTracks = j
        emit?(id, "tracks", j)
    }

    /// "Lektor - [Polish]" -> "pol"
    private func lang(_ n: String) -> String {
        let m = ["polish": "pol", "english": "eng", "german": "deu", "french": "fra", "spanish": "spa",
                 "italian": "ita", "russian": "rus", "ukrainian": "ukr", "czech": "ces"]
        let l = n.lowercased()
        return m.first { l.contains($0.key) }?.value ?? ""
    }
}
