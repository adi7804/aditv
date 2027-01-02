import Foundation
import Security

struct Konto: Codable, Equatable { var url: String; var user: String; var pass: String }
struct Kategoria: Identifiable, Hashable { let id: String; let nazwa: String }
struct Kanal: Identifiable, Hashable { let id: String; let nazwa: String; let kategoria: String; let logo: URL? }

struct Blad: LocalizedError {
    let tekst: String
    var errorDescription: String? { tekst }
}

/// Serwer Xtream Codes. Raz podaje liczby, raz napisy, dlatego czytamy JSON recznie.
struct Serwer {
    let konto: Konto
    private static let sesja: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 40
        return URLSession(configuration: c)
    }()
    private static let znaki = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
    private static func kod(_ s: String) -> String { s.addingPercentEncoding(withAllowedCharacters: znaki) ?? s }

    static func adres(_ s: String) -> String? {
        var t = s.trimmingCharacters(in: .whitespacesAndNewlines)
        if t.range(of: "^https?://", options: [.regularExpression, .caseInsensitive]) == nil { t = "http://" + t }
        guard let u = URLComponents(string: t), let h = u.host, h.contains("."), let sch = u.scheme else { return nil }
        return "\(sch.lowercased())://\(h)" + (u.port.map { ":\($0)" } ?? "")
    }

    private func pobierz(_ akcja: String?) async throws -> Any {
        var s = "\(konto.url)/player_api.php?username=\(Self.kod(konto.user))&password=\(Self.kod(konto.pass))"
        if let akcja { s += "&action=\(akcja)" }
        guard let u = URL(string: s) else { throw Blad(tekst: "Adres serwera jest niepoprawny.") }
        let wynik: (Data, URLResponse)
        // opis bledu systemu zawiera adres z haslem, wiec go nie pokazujemy
        do { wynik = try await Self.sesja.data(from: u) } catch { throw Blad(tekst: "Brak połączenia z serwerem. Sprawdź adres i internet.") }
        let kodOdp = (wynik.1 as? HTTPURLResponse)?.statusCode ?? 0
        guard kodOdp == 200 else { throw Blad(tekst: "Serwer odpowiedział kodem \(kodOdp).") }
        guard let j = try? JSONSerialization.jsonObject(with: wynik.0) else { throw Blad(tekst: "Serwer przysłał niezrozumiałą odpowiedź.") }
        return j
    }

    private static func tekst(_ v: Any?) -> String {
        if let s = v as? String { return s }
        if let n = v as? NSNumber { return n.stringValue }
        return ""
    }

    func sprawdz() async throws {
        let j = try await pobierz(nil) as? [String: Any]
        let u = j?["user_info"] as? [String: Any]
        guard Self.tekst(u?["auth"]) == "1" else { throw Blad(tekst: "Zły login lub hasło.") }
        let st = Self.tekst(u?["status"])
        if !st.isEmpty && st.lowercased() != "active" { throw Blad(tekst: "Konto IPTV nie jest aktywne (\(st)).") }
    }

    func kategorie() async throws -> [Kategoria] {
        (try await pobierz("get_live_categories") as? [[String: Any]] ?? []).map {
            Kategoria(id: Self.tekst($0["category_id"]), nazwa: Self.tekst($0["category_name"]))
        }.filter { !$0.id.isEmpty }
    }

    func kanaly() async throws -> [Kanal] {
        var byly = Set<String>()
        return (try await pobierz("get_live_streams") as? [[String: Any]] ?? []).compactMap {
            let id = Self.tekst($0["stream_id"])
            guard !id.isEmpty, byly.insert(id).inserted else { return nil }
            return Kanal(id: id, nazwa: Self.tekst($0["name"]), kategoria: Self.tekst($0["category_id"]), logo: URL(string: Self.tekst($0["stream_icon"])))
        }
    }

    func obraz(_ k: Kanal) -> URL? {
        URL(string: "\(konto.url)/live/\(Self.kod(konto.user))/\(Self.kod(konto.pass))/\(k.id).m3u8")
    }
}

/// Dane logowania leza w pęku kluczy Apple TV, nigdy w plikach aplikacji.
enum Sejf {
    private static let baza: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "aditv", kSecAttrAccount as String: "konto"]
    static func czytaj() -> Konto? {
        var q = baza; q[kSecReturnData as String] = true
        var w: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &w) == errSecSuccess, let d = w as? Data else { return nil }
        return try? JSONDecoder().decode(Konto.self, from: d)
    }
    @discardableResult static func zapisz(_ k: Konto?) -> Bool {
        SecItemDelete(baza as CFDictionary)
        guard let k, let d = try? JSONEncoder().encode(k) else { return k == nil }
        var q = baza
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }
}

@MainActor
final class Stan: ObservableObject {
    /// zmyslone kanaly do podgladu, bez serwera
    nonisolated static let pokaz = ProcessInfo.processInfo.arguments.contains("-pokaz")

    @Published var konto: Konto?
    @Published var kategorie: [Kategoria] = []
    @Published var kanaly: [String: [Kanal]] = [:]
    @Published var blad: String?
    @Published var laduje = false

    init() {
        if Self.pokaz { konto = Konto(url: "", user: "", pass: ""); wypelnijPokaz() } else { konto = Sejf.czytaj() }
    }

    func zaloguj(_ k: Konto) async throws {
        try await Serwer(konto: k).sprawdz()
        Sejf.zapisz(k)
        konto = k
    }

    func wyloguj() {
        Sejf.zapisz(nil)
        konto = nil; kategorie = []; kanaly = [:]; blad = nil
    }

    func wczytaj() async {
        guard !Self.pokaz, !laduje, let k = konto else { return }
        laduje = true; blad = nil
        defer { laduje = false }
        do {
            let s = Serwer(konto: k)
            async let a = s.kategorie()
            async let b = s.kanaly()
            let (kat, kan) = try await (a, b)
            guard konto == k else { return }
            kanaly = Dictionary(grouping: kan, by: \.kategoria)
            kategorie = kat.filter { kanaly[$0.id] != nil }
            if kategorie.isEmpty { blad = "Serwer nie podał żadnych kanałów." }
        } catch { blad = error.localizedDescription }
    }

    private func wypelnijPokaz() {
        let n = ["Polskie", "Sport", "Filmowe", "Dla dzieci", "Muzyka", "Informacje", "Dokument"]
        kategorie = n.enumerated().map { Kategoria(id: "\($0)", nazwa: $1) }
        for (i, k) in n.enumerated() {
            kanaly["\(i)"] = (1...14).map { Kanal(id: "\(i)-\($0)", nazwa: "\(k) \($0)", kategoria: "\(i)", logo: nil) }
        }
    }
}
