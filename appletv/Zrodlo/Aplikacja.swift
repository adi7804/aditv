import SwiftUI

/// Adi TV na Apple TV, wersja testowa: logowanie, kanaly i data waznosci podpisu.
@main
struct Aplikacja: App {
    @StateObject private var stan = Stan()
    var body: some Scene {
        WindowGroup {
            ZStack {
                Barwa.tlo.ignoresSafeArea()
                if stan.konto == nil { Logowanie() } else { Kanaly() }
            }
            .environmentObject(stan)
            .preferredColorScheme(.dark)
        }
    }
}

enum Barwa {
    static let tlo = Color(red: 13/255, green: 13/255, blue: 15/255)
    static let pole = Color(red: 28/255, green: 28/255, blue: 32/255)
    static let szary = Color(red: 169/255, green: 169/255, blue: 178/255)
    static let czerwony = Color(red: 217/255, green: 37/255, blue: 47/255)
}

struct Logo: View {
    var rozmiar: CGFloat = 54
    var body: some View {
        HStack(spacing: rozmiar * 0.12) {
            Text("ADI").foregroundColor(.white)
            Text("TV").foregroundColor(Barwa.czerwony)
        }
        .font(.system(size: rozmiar, weight: .black))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Adi TV")
    }
}

/// Do kiedy dziala podpis. Apple zapisuje to w pliku dolaczanym przy podpisywaniu.
enum Waznosc {
    static let data: Date? = {
        guard let u = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let d = try? Data(contentsOf: u),
              let a = d.range(of: Data("<plist".utf8)),
              let b = d.range(of: Data("</plist>".utf8)), a.lowerBound < b.upperBound,
              let p = try? PropertyListSerialization.propertyList(from: d.subdata(in: a.lowerBound..<b.upperBound), format: nil) as? [String: Any]
        else { return nil }
        return p["ExpirationDate"] as? Date
    }()

    static func opis(teraz: Date = Date()) -> String {
        if Stan.pokaz { return "Ważna do 9 stycznia 2027, 14:30 (zostało: 6 dni)" }
        guard let d = data else { return "Ważność: brak danych" }
        let f = DateFormatter()
        f.locale = Locale(identifier: "pl_PL")
        f.dateFormat = "d MMMM yyyy, HH:mm"
        let godziny = max(0, Int(d.timeIntervalSince(teraz) / 3600))
        let ile = godziny >= 48 ? "\(godziny / 24) dni" : "\(godziny) godz."
        return "Ważna do \(f.string(from: d)) (zostało: \(ile))"
    }
}

struct Stopka: View {
    private var wersja: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "" }
    var body: some View {
        TimelineView(.periodic(from: .now, by: 60)) { t in
            Text("\(Waznosc.opis(teraz: t.date))   ·   wersja testowa \(wersja)")
                .font(.system(size: 24))
                .foregroundColor(Barwa.szary)
        }
    }
}
