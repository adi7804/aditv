import SwiftUI
import AVKit

struct Logowanie: View {
    @EnvironmentObject private var stan: Stan
    @State private var url = ""
    @State private var user = ""
    @State private var pass = ""
    @State private var blad: String?
    @State private var trwa = false
    @State private var film: Film?

    var body: some View {
        VStack(alignment: .leading, spacing: 30) {
            Logo(rozmiar: 90)
            Text("Zaloguj się do swojej listy IPTV").font(.system(size: 40, weight: .bold))
            Text("Najłatwiej wpisać to z iPhone'a: wejdź w pole, a na telefonie pojawi się klawiatura.")
                .font(.system(size: 28)).foregroundColor(Barwa.szary)
            TextField("Adres serwera", text: $url).keyboardType(.URL).textContentType(.URL).modifier(Pole())
            TextField("Login", text: $user).textContentType(.username).modifier(Pole())
            SecureField("Hasło", text: $pass).textContentType(.password).modifier(Pole())
            if let blad { Text(blad).font(.system(size: 30, weight: .semibold)).foregroundColor(Barwa.czerwony) }
            HStack(spacing: 30) {
                Button(trwa ? "Łączę…" : "Zaloguj") { Task { await zaloguj() } }.disabled(trwa)
                Button("Obraz testowy") { film = .test }
            }
            Spacer()
            Stopka()
        }
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
        .frame(maxWidth: 1100, maxHeight: .infinity, alignment: .leading)
        .frame(maxWidth: .infinity, alignment: .leading)
        .fullScreenCover(item: $film) { Ogladanie(film: $0) }
    }

    private func zaloguj() async {
        blad = nil
        guard let a = Serwer.adres(url) else { blad = "Adres serwera jest niepoprawny."; return }
        let u = user.trimmingCharacters(in: .whitespaces), p = pass.trimmingCharacters(in: .whitespaces)
        guard !u.isEmpty, !p.isEmpty else { blad = "Wpisz login i hasło."; return }
        trwa = true
        defer { trwa = false }
        do { try await stan.zaloguj(Konto(url: a, user: u, pass: p)) } catch { blad = error.localizedDescription }
    }
}

struct Pole: ViewModifier {
    func body(content: Content) -> some View {
        content.background(Barwa.pole, in: Capsule()).overlay(Capsule().stroke(.white.opacity(0.25), lineWidth: 2))
    }
}

struct Kanaly: View {
    @EnvironmentObject private var stan: Stan
    @State private var wybrana: String?
    @State private var film: Film?
    @State private var pytaj = false

    private var lista: [Kanal] { stan.kanaly[wybrana ?? stan.kategorie.first?.id ?? ""] ?? [] }

    var body: some View {
        VStack(alignment: .leading, spacing: 30) {
            HStack(spacing: 30) {
                Logo()
                Text("Kanały").font(.system(size: 40, weight: .bold)).padding(.leading, 20)
                Spacer()
                Button("Obraz testowy") { film = .test }
                Button("Aktualizuj") { Task { await stan.wczytaj() } }
                Button("Wyloguj") { pytaj = true }
            }
            .font(.system(size: 28)).focusSection()
            tresc
            Stopka()
        }
        .task {
            if ProcessInfo.processInfo.arguments.contains("-film") { film = .test }
            if stan.kategorie.isEmpty { await stan.wczytaj() }
        }
        .fullScreenCover(item: $film) { Ogladanie(film: $0) }
        .alert("Wylogować z listy IPTV?", isPresented: $pytaj) {
            Button("Wyloguj", role: .destructive) { stan.wyloguj() }
            Button("Zostaję", role: .cancel) {}
        }
    }

    @ViewBuilder private var tresc: some View {
        if stan.laduje {
            ProgressView("Wczytuję kanały…").frame(maxWidth: .infinity, maxHeight: .infinity)
        } else if let b = stan.blad {
            VStack(spacing: 30) {
                Text(b).font(.system(size: 34, weight: .semibold))
                Button("Spróbuj ponownie") { Task { await stan.wczytaj() } }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
        } else {
            HStack(alignment: .top, spacing: 50) {
                ScrollView {
                    LazyVStack(spacing: 10) {
                        ForEach(stan.kategorie) { k in
                            Button { wybrana = k.id } label: {
                                Text(k.nazwa).lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
                            }
                            .buttonStyle(Wiersz(wybrany: k.id == (wybrana ?? stan.kategorie.first?.id)))
                        }
                    }.padding(12)
                }
                .frame(width: 460).focusSection()
                ScrollView {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 24), count: 3), spacing: 24) {
                        ForEach(lista) { k in
                            Button { otworz(k) } label: { Kafelek(kanal: k) }.buttonStyle(Wiersz())
                        }
                    }.padding(12).frame(maxWidth: .infinity)
                }
                .frame(maxWidth: .infinity).id(wybrana).focusSection()
            }
        }
    }

    private func otworz(_ k: Kanal) {
        if Stan.pokaz { film = .test; return }
        guard let konto = stan.konto, let u = Serwer(konto: konto).obraz(k) else { return }
        film = Film(nazwa: k.nazwa, adres: u)
    }
}

struct Kafelek: View {
    let kanal: Kanal
    var body: some View {
        HStack(spacing: 20) {
            AsyncImage(url: kanal.logo) { $0.resizable().scaledToFit() } placeholder: {
                Image(systemName: "tv").foregroundColor(Barwa.szary)
            }.frame(width: 84, height: 60)
            Text(kanal.nazwa).lineLimit(2).minimumScaleFactor(0.8).multilineTextAlignment(.leading)
                .frame(maxWidth: .infinity, alignment: .leading)
        }.frame(height: 84).frame(maxWidth: .infinity)
    }
}

/// Biala ramka na wybranym elemencie, tak jak na telewizorze.
struct Wiersz: ButtonStyle {
    var wybrany = false
    func makeBody(configuration: Configuration) -> some View { Tresc(c: configuration, wybrany: wybrany) }
    struct Tresc: View {
        let c: Configuration
        let wybrany: Bool
        @Environment(\.isFocused) private var fokus
        var body: some View {
            c.label
                .font(.system(size: 28, weight: wybrany || fokus ? .bold : .regular))
                .foregroundColor(.white)
                .padding(.horizontal, 24).padding(.vertical, 16)
                .background(Barwa.pole, in: RoundedRectangle(cornerRadius: 12))
                .overlay(alignment: .leading) {
                    if wybrany { Capsule().fill(Barwa.czerwony).frame(width: 6).padding(.vertical, 14) }
                }
                .overlay(RoundedRectangle(cornerRadius: 12).stroke(.white, lineWidth: fokus ? 5 : 0))
                .scaleEffect(c.isPressed ? 0.97 : 1)
        }
    }
}

struct Film: Identifiable {
    let id = UUID()
    let nazwa: String
    let adres: URL
    /// publiczny obraz probny Apple, sprawdza samo odtwarzanie bez listy IPTV
    static var test: Film {
        Film(nazwa: "Obraz testowy", adres: URL(string: "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8")!)
    }
}

struct Ogladanie: View {
    let film: Film
    @Environment(\.dismiss) private var zamknij
    @State private var blad: String?

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if let blad {
                VStack(spacing: 30) {
                    Text(film.nazwa).font(.system(size: 44, weight: .bold))
                    Text(blad).font(.system(size: 30)).foregroundColor(Barwa.szary)
                    Button("Wróć") { zamknij() }
                }
            } else {
                Odtwarzacz(film: film, blad: $blad).ignoresSafeArea()
            }
        }
        .onExitCommand { zamknij() }
    }
}

struct Odtwarzacz: UIViewControllerRepresentable {
    let film: Film
    @Binding var blad: String?

    final class Opiekun { var obserwacja: NSKeyValueObservation? }
    func makeCoordinator() -> Opiekun { Opiekun() }

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        let element = AVPlayerItem(url: film.adres)
        let tytul = AVMutableMetadataItem()
        tytul.identifier = .commonIdentifierTitle
        tytul.value = film.nazwa as NSString
        tytul.extendedLanguageTag = "und"
        element.externalMetadata = [tytul]
        context.coordinator.obserwacja = element.observe(\.status) { e, _ in
            guard e.status == .failed else { return }
            let kod = (e.error as NSError?)?.code ?? 0
            DispatchQueue.main.async { blad = "Nie udało się odtworzyć (kod \(kod))." }
        }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback)
        let p = AVPlayer(playerItem: element)
        let v = AVPlayerViewController()
        v.player = p
        v.videoGravity = .resizeAspect
        p.play()
        return v
    }

    func updateUIViewController(_ v: AVPlayerViewController, context: Context) {}

    /// konto IPTV moze miec jedno polaczenie, dlatego od razu je zwalniamy
    static func dismantleUIViewController(_ v: AVPlayerViewController, coordinator: Opiekun) {
        coordinator.obserwacja = nil
        v.player?.pause()
        v.player?.replaceCurrentItem(with: nil)
        v.player = nil
    }
}
