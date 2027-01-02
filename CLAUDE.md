# Adi TV: własny odtwarzacz IPTV na telewizor Samsung (Tizen)

Właściciel: Adi. Pisz po polsku, krótko, krok po kroku.

## Co to jest
Aplikacja webowa Tizen (HTML, CSS, JS bez frameworków). Logowanie Xtream Codes, odtwarzanie przez AVPlay.
Dane serwera, login i hasło Adi wpisuje sam na telewizorze. Nigdy nie zapisuj ich w plikach i nie proś o nie na czacie.

## Pliki
- `app/config.xml`: ustawienia aplikacji (wersja, uprawnienia, `touch.device.support` włącza dotyk)
- `app/style.css`: wygląd, kolory na górze w `:root`
- `app/app.js`: cała logika: serwer, ekrany, odtwarzacz, dotyk, pilot
- `app/demo.js`, `app/demo-art.js`: zmyślone tytuły i okładki trybu demo
- `narzedzia/zbuduj.py`: buduje `AdiTV.wgt` i `podglad.html`
- `narzedzia/art.py`: rysuje okładki demo (potrzebne czcionki z Linuksa, zwykle niepotrzebny)

## Wygląd
Filmowy, w stylu serwisu VOD: czarne tło, białe napisy, jeden czerwony akcent, duży baner, rzędy okładek. Nie bajkowo.
Zakładki: Start, Kanały, Sport, Filmy, Seriale, Nowo dodane, Nowości, Ulubione. Przycisk Aktualizuj odświeża listę.
Wszystko musi działać na dotyk i na pilot, także przy ekranie w pionie.

## Aktualizacje przez GitHub
Źródłem jest repozytorium `adi7804/aditv`, gałąź `main`. Jest publiczne: żadnych loginów, haseł, kluczy ani adresów serwera.
Telewizor pobiera `tv/aktualizacja.json` z `main` przy starcie i po Aktualizuj. Zmiana na `main` trafia więc od razu na TV.
- `app/start.js`: starter. Sprawdza wersję, zapisuje nową, wraca do poprzedniej, gdy nowa nie wstanie.
- `app/wersja.js` i `tv/aktualizacja.json`: tworzy je `zbuduj.py`, nie edytuj ręcznie.
- `AdiTV.wgt` i `podglad.html` nie są w repozytorium, buduje je `zbuduj.py`.

## Po każdej zmianie
1. Podnieś `version` w `app/config.xml` (np. 1.1.0 na 1.1.1). Bez tego telewizor nie pobierze zmiany.
2. Nie zmieniaj identyfikatora `AdiTvPlay1`, inaczej TV potraktuje ją jak nową aplikację.
3. Uruchom `python narzedzia/zbuduj.py`.
4. Pokaż Adiemu `podglad.html`. Po jego zgodzie wyślij zmianę na `main`.
5. Ponowna instalacja przez Apps2Samsung jest potrzebna tylko po zmianie `config.xml` (poza wersją), ikony, `index.html` w `<head>`, `demo-art.js` lub `start.js`. Przy zmianie `start.js`, bez której nowy kod nie zadziała, podnieś też `SHELL`.

## Top 10
Dwa rzędy na Starcie: filmy i seriale. Ranking tygodnia z TMDB (trending/week), pokazujemy tylko tytuły, które są w IPTV Adiego.
Kolejność wybiera Adi (`topo`): ocena i rok (domyślnie), rok i ocena albo popularność. Tytuł z mniej niż 20 głosami w TMDB nie wygrywa oceną (`topR`).
Klucz API TMDB Adi wpisuje sam na telewizorze (Ustawienia, Włącz Top 10). Nigdy nie zapisuj go w plikach.
Filmweb nie ma oficjalnego API, dlatego nie jest źródłem.

## Gry dla dzieci i Nasze zwierzątka
Dwie osobne aplikacje w tym samym repozytorium, z tą samą autoaktualizacją (tylko przy starcie, zabawy nie przerywa).
- `gry/zrodlo/`, `zwierzatka/zrodlo/`: `index.html` to cała aplikacja, obok `config.xml`, ikona i czcionki.
- `wspolne/start.js`: starter obu gier. `narzedzia/zbuduj_gry.py`: buduje `aktualizacja.json`, `.wgt` i `podglad-*.html`.
- Po zmianie: podnieś `version` w `config.xml` tej gry, uruchom `python narzedzia/zbuduj_gry.py`, pokaż podgląd, po zgodzie wyślij na `main`.
- Nie zmieniaj identyfikatorów `GryDzieci1` i `Zwierzaki1` ani kluczy `zabawy`, `praca*`, `zwierzatka` w localStorage: tam są zapisy dzieci. Nowy kod musi czytać stare zapisy.
- Zwierzątka 3D w obu grach: Microsoft Fluent Emoji (MIT), głowy w `A3`. W Zwierzątkach ciałko rysuje `draw1`, a `B` trzyma miejsca oczu i ust.
- Wygląd 3D w Zwierzątkach: `R`, `O`, `E`, `Q` same dodają światło i cień (`gr`), `X` rysuje bryłę z bokiem i górą, `Rf`, `Of`, `Ef`, `Qf` są płaskie. Obrazki (`P3`, `A3`) są raz w `DF`, w scenie tylko `<use>` (`U3`). Nie używaj filtrów SVG, bo telewizor by zwalniał.
- Głosy w Zwierzątkach (`GL`): pies, kot, świnka i żaba to nagrania CC0 z freesound.org (przez ESC-50), reszta zrobiona komputerowo. Dotyk: `petTap`, trzy szybkie klepnięcia: chichot, głaskanie: `petRub` i `PZ`.
- Nie wpisuj imion dzieci do repozytorium. Imiona są w ustawieniach aplikacji na telewizorze.

## Gry na kamerę (osobna aplikacja)
- Kod jest w `gry/zrodlo/index.html`, ale w „Gry dla dzieci” nie ma do nich kafelka (decyzja Adiego). Menu pokazuje tylko aplikacja „Gry na kamerę” (`SAM`). Widoki w `KG` (ksiezniczki, taniec, uklad, rytm, disko, lustro, krzywe, budka, banki, zniwa, bramkarz, babajaga, wyscig, czary), wspólna pętla `kstep`. Świat ma wysokość 900 i zmienną szerokość `CW`.
- Kamera: `camOn`, `camOff` (`getUserMedia`). Uprawnienia są w `kamera/zrodlo/config.xml`.
- Obraz zostaje w aplikacji: nie zapisuj go i nie wysyłaj. Kamera gaśnie po wyjściu z gier na kamerę. Zdjęcia z budki są tylko w pamięci.
- Ruch: różnica klatek na siatce `M` (`grab`, `hand`), połowy ekranu w `LV`. Twarze: pico (MIT), dane `FF`, `scanner` szuka, `track` śledzi z przechyłem. Przebrania: `MA`. Obrazki 3D: `KI` (Fluent Emoji, MIT).
- Telewizor daje kamerę tylko aplikacji z uprawnieniem `http://developer.samsung.com/privilege/camera` i podpisem Partner (potwierdzone na Movingstyle 1.01.2027; w Apps2Samsung: Ustawienia, Instalowanie, Typ certyfikatu: Partner, potem z powrotem Automatyczny). Dlatego jest osobna aplikacja `kamera/zrodlo` (`GryKamera1`, `GryNaKamere.wgt`): ta sama treść i te same aktualizacje co `gry`, flaga `WGT.tylko`. Podpis Partner ma inny certyfikat autora, więc nie wgrywaj nim `GryDzieci1`, bo trzeba by usunąć starą wersję z obrazkami dzieci. Wersje w obu `config.xml` muszą być takie same.
- „Pokaz bez kamery” (`demo`) służy do podglądu na iPhonie.
- Księżniczki (`ksiezniczki`): żywa buzia w złotej ramie, a suknia, fryzura (z kolorem), korona i makijaż to osobne warstwy do mieszania. Nie zmieniamy ubrań dzieci na obrazie z kamery, stroje są tylko namalowane.
- Przebieg (`KSC.f`): `start`, `live` (skan buzi), `ok` (ocena), pusto (przebieranie). Kamera działa tylko w czasie skanu, zdjęcie buzi jest tylko w pamięci (`KSK`) i znika po zamknięciu aplikacji. Każda osoba ma własny panel (`ksia(j)`, `data-q`), działa na `pointerdown`, żeby dwie osoby mogły klikać naraz.
- Gry taneczne (`TAN`): dzieci nie zdążą czytać, więc polecenia mówi głos, a tancerz pokazuje ruch. Nie dodawaj napisów z poleceniami.
- Muzyka w tańcach: prawdziwe nagrania CC0 (Adi nie chce brzmienia syntezatora), pętle w `kamera/obrazy/m_*.mp3`, tempo w `PIO`. Autorzy: HoliznaCC0 (Wesoło, Groove), Alexander Nakarada (Fajerwerki, Wakacje), Kevin MacLeod (Funky, Bollywood, Słońce), FreePD (Ukulele). Źródło: github.com/SoundSafari/CC0-1.0-Music. `mgraj`, `mstop`, `mbt` = numer uderzenia.
- Głos: `gmow('klucz')`, zdania w `GLS`, plik `glos.mp3` (piper, głos Gosia, CC0), robi go `narzedzia/taniec/mow.py`. Przy wejściu do każdej gry na kamerę mówi `i_nazwa`.
- Tancerze `TN`: własne modele 3D (`narzedzia/taniec/tancerz.py`), ruch w paskach 6 klatek `r_kto_ruch.webp`. Lewa ręka na ekranie pomarańczowa, prawa niebieska, kółka przy dziecku w tych samych kolorach (`RK`). Trafienia: `zrob`, `strefy`.
- Obrazki warstw są w `kamera/obrazy` (nie w `aktualizacja.json`, bo ta siedzi w localStorage). Gra pobiera je z `main` i trzyma w IndexedDB `gryobrazy`. Położenie warstw: `KPOZ`, miniatury: `KMI`. Po zmianie obrazka podnieś `WER` w `obrazy.py` i `KWER` w grze.
- Stroje są wymyślone i zrobione w 3D (Blender, `narzedzia/ksiezniczki/stroje.py`, ścieżki ustawione na katalog roboczy). Makijaż rysuje `KMK`. Bez postaci z bajek i filmów.

## Odtwarzacz, EPG, zwiastuny
- Przewijanie: pasek ma fokus, strzałki lewo/prawo (też trzymane) ustawiają cel w `P.sk`, `seekTo` idzie dopiero po puszczeniu.
- Dźwięk i napisy: `getTotalTrackInfo`, `setSelectTrack`. Napisy rysujemy sami w `#sub`. Napisów obrazkowych (typ 1) nie pokażemy. Gdy TV nie podaje języka, bierzemy go z nagłówka MKV (`probe`, `mkvTracks`), a w ostateczności z treści napisów (`sniff`).
- Obraz: zawsze cały kadr w oryginalnych proporcjach. Adi nie chce ucinania ani rozciągania, nie dodawaj powiększania. Pliki 3840×2160 miewają pasy nagrane na stałe. Nie da się tego wykryć z danych serwera, a ręcznego oznaczania Adi nie chce.
- EPG: `get_short_epg` tylko dla widocznych kanałów, najwyżej 2 zapytania naraz.
- Zwiastun: YouTube nie działa z aplikacji uruchamianej z pliku (błąd 153), dlatego ramka ładuje `zwiastun.html` z GitHub Pages (Settings, Pages, main, root).

## Sport i przypomnienia
- Wydarzenia bierzemy z EPG kanałów sportowych (polskich, jeśli są), rozpoznaje je lista wyrażeń `DY` i `NOEV`. Flashscore zabrania kopiowania danych, nie używaj go.
- Ikony dyscyplin: `sik(y,tytuł)` i lista `SI`, obrazki `.si-*` na końcu `style.css` robi `narzedzia/ikony_sport.py` z własnych modeli 3D w `narzedzia/ikony3d` (Blender). Adi wybrał styl „jak ze zdjęcia”: realistyczny sprzęt bez tła, nie emoji. Nowa pozycja w `DY` musi mieć tam ikonę.
- Przypomnienia: `aditv.rem`, sprawdzane co 10 s, tylko gdy aplikacja działa. Okno `#rem` jest nad wszystkim, także nad odtwarzaczem.

## Kategorie, wersje, nowe odcinki, wyłącznik
- `RAW` to wszystko z serwera (zapisywane w IndexedDB), `D` to widok po `build()`: bez ukrytych kategorii, z połączonymi wersjami. Po zmianie `hid` wywołaj `build()` i `render()`.
- Wersje łączy ten sam numer TMDB albo ten sam oczyszczony tytuł i rok. `rep[klucz]` to okładka, `grp` lista wersji. Do ulubionych używaj `isFav`, nie `fav[...]`.
- Nowe odcinki: `epCheck` pyta serwer o ulubione i zaczęte seriale (najwyżej 40, co 6 godzin, nie w trakcie oglądania). Otwarcie serialu kasuje znaczek.
- Wyłącznik (`slp`) zatrzymuje odtwarzanie, telewizora nie wyłącza.

## Ostatnie kanały i podobne tytuły
- `rch`: ostatnio oglądane kanały (po 8 s oglądania). Przycisk w odtwarzaczu i strzałka w lewo przy ukrytym pasku wracają na poprzedni kanał.
- Podobne: `recommendations` z TMDB, tylko tytuły z biblioteki. Bez klucza albo przy mniej niż 4 trafieniach: ta sama kategoria.

## Obejrzane, czołówka, wygląd napisów, aktorzy
- `seen` (film `vod:ID`, odcinek `ep:ID`) od 93% filmu, `sn` to liczba obejrzanych odcinków do paska na okładce. `cont[serial].id` wskazuje następny odcinek.
- Czołówka: `intro[serial]={f,t,a}` w sekundach, zaznacza ją Adi. Działa, gdy czołówka jest w tym samym miejscu odcinka.
- Napisy: `sst` (rozmiar, kolor, tło) na stałe, przesunięcie `P.so` tylko dla bieżącego filmu (`setSubtitlePosition`, plus to później).
- Aktorzy: `credits` ze zdjęciami i `person/combined_credits` z TMDB, tylko tytuły z biblioteki, potrzebny klucz. W serialach obsada jest pod odcinkami, Adi chce ją tam zostawić.
- Dźwięk i napisy na stronie filmu (`trkBox`, `want`): lista z nagłówka MKV. Przy jednym połączeniu na koncie czytamy ją dopiero po kliknięciu. Bez listy wybiera się sam język.

## Program kanału i archiwum
- Kanały i przycisk Program pokazują też to, co było. Pełna tabela: `epgFull` (`get_simple_data_table`), krótka na wiersze: `epgGet`. Widok: `gdLoad`, `gdDraw`, `gdPick`.
- `ar` w kanale to liczba dni archiwum (`tv_archive_duration`), 0 bez archiwum. `canArc` mówi, czy program da się odtworzyć.
- Archiwum odtwarza `play(i,null,0,program)`, adres buduje `arcUrl` (trzy postacie, działająca zapamiętana w `arcv`), godzina w strefie serwera. Przewijanie to nowe połączenie od innej minuty, dlatego skoki są co minutę.
- Po nagraniu leci następny program, a po dogonieniu anteny kanał na żywo.

## Powrót na górny pasek
- Wstecz w przewiniętej liście (`toBar`) daje fokus zakładce, lista zostaje w miejscu, strzałka w dół (`fromBar`) wraca. Drugie Wstecz idzie na Start. Dla dotyku jest przycisk `#gup`.
- Przypomnienie z programu: klik w przyszły program (`gdPick`), ten sam mechanizm `rem` co w Sporcie.

## Filtry, baner, dni w programie
- Filtry w Filmach i Serialach: `flt[t]` (kolejność, rok, ocena, nieobejrzane, 4K), liczy `fltRun`. Zapamiętana jest tylko kolejność (`srt_vod`, `srt_series`).
- Baner: do 6 nowości (`HE`, `hn`), zmienia się po 9 s bez dotykania pilota, ekranu i myszy. Strzałka za ostatnim przyciskiem przechodzi do następnej, palec przesuwa.
- Program kanału: strzałki w lewo i w prawo zmieniają dzień (`gdSide`), kursor zostaje przy podobnej godzinie.

## iPhone i iPad (`telefon/`)
Strona z GitHub Pages dodana do ekranu początkowego: https://adi7804.github.io/aditv/telefon/. Kod wspólny z `app/`, więc zmiana na `main` trafia też na telefon.
- `telefon/most.js` (przed `app.js`) i `telefon/telefon.css`: jedyne różnice. `telefon/index.html` tworzy `zbuduj.py` albo `zbuduj_telefon.py`, nie edytuj ręcznie. Po każdej zmianie w `app/` lub `telefon/` uruchom budowanie.
- Listy idą przez pośrednika na Cloudflare Adiego (`telefon/posrednik.js`, sekret `SERWER`), bo serwer nie wpuszcza stron. Obraz leci prosto z serwera.
- Nowa wersja na telefonie: `check` w `most.js` porównuje znaczniki plików w `index.html` na serwerze z działającymi (przy starcie, po Aktualizuj i po powrocie po 30 min). GitHub Pages i Safari trzymają stronę do 10 minut.
- Kanały (HLS) i MP4 gra Safari, MKV otwiera VLC (`vlc-x-callback`). VLC nie oddaje miejsca zatrzymania, dlatego jest przycisk Obejrzane.
- Klucze localStorage i atrybuty `data-*` z `most.js` nie mogą się powtarzać w `app.js` (`aditv.posrednik`, `data-tel`).
- Natywny szkic z `iphone/` na gałęzi roboczej jest porzucony: bez płatnego konta Apple wygasałby co 7 dni.

## Apple TV (`appletv/`, gałąź `apple-tv`, test od 2.01.2027)
- Natywna aplikacja SwiftUI, bo tvOS nie ma widoku strony. Apple TV Adiego: A1842 (4K 1. gen., najwyżej tvOS 26).
- Push na `apple-tv` buduje na GitHubie (`.github/workflows/appletv.yml`) i odkłada `AdiTV-AppleTV.ipa` oraz zrzuty na gałąź `apple-tv-gotowe`. Ikony robi `appletv/ikona.py`, projekt `xcodegen` z `project.yml`.
- Plik jest niepodpisany. Podpis darmowym kontem Apple działa 7 dni, dlatego na dole ekranu jest data ważności (`Waznosc`).
- Login IPTV siedzi w pęku kluczy. Nie pokazuj w błędach adresów, bo zawierają hasło.

## Synchronizacja
- Ulubione, obejrzane, `sn`, `cont` i `pos` idą przez pośrednika (`/syn`, magazyn KV `DANE`). Adres: `aditv.posrednik`, na TV w Ustawieniach, Synchronizacja. Każde urządzenie musi mieć ten sam login IPTV.
- `syn` to mapa `{"f|vod:5":[czas, wartość lub null]}`, wygrywa nowsza zmiana (`synScan`, `synMerge`). Reguła remisu musi być taka sama w `posrednik.js`. `ls()` sam zgłasza zmianę (`synSoon`), w trakcie filmu nic nie nadpisujemy.
- Adres pośrednika jest w kodzie na życzenie Adiego (`POSR` w `app.js`, `DOM` w `most.js`, muszą być takie same). Pusty zapis `aditv.posrednik` na TV znaczy: synchronizacja wyłączona. Adres serwera IPTV zostaje tylko w sekrecie `SERWER`.
- Po zmianie `telefon/posrednik.js` nowy kod trzeba wgrać do Cloudflare: Adi wkleja go sam albo daje klucz API przez formularz (wysyłka na `/workers/scripts/aditv/content`, bez ruszania ustawień).

## Starsze Tizeny (projektor Freestyle z 2022, Tizen 6.5, Chromium 85)
- Nie używaj CSS i JS nowszych niż Chromium 85: bez `inset`, `:is`, `:has`, `dvh`, `.at()`. `aspect-ratio` ma zamiennik w `@supports not` na końcu `style.css`, dopisz go przy nowych okładkach.

## Ulubione kanały
- Zakładka Ulubione na górnym pasku i rząd na Starcie: tylko filmy i seriale (decyzja Adiego). Ulubione kanały są wyłącznie w Kanałach.
- W Kanałach zakładka `*fav` (`catL`), gwiazdka przy każdym kanale (`.fvb`). Kolejność: tak, jak Adi je dodawał. Kanał w górę i w dół (`step`) chodzi po wybranej zakładce.

## Skrót na iPhonie
- Skrót wysyła POST na `http://IP:8001/api/v2/applications/AdiTvPlay1.AdiTV` z treścią JSON zawierającą `ulubione`. `runArgs` czyta dane uruchomienia, `startView` otwiera wtedy Kanały, Ulubione. Zwykłe uruchomienie otwiera Start (decyzja Adiego).
- Ustawienia, „Dane uruchomienia” pokazują, co telewizor przekazał. Potwierdzone na Movingstyle: treść dochodzi. Gdy aplikacja już działa, polecenie odczytuje `runAgain` (zdarzenie `appcontrol`).

## Stan (31.12.2026)
Wersja 1.14.1 otwiera ulubione ze skrótu także wtedy, gdy aplikacja już działa. Wersja 1.14.0 otwiera ulubione kanały ze skrótu na iPhonie. Wersja 1.13.0 zmienia ikony dyscyplin na realistyczne 3D. Wersja 1.12.0 dodaje ikony dyscyplin w Sporcie. Wersja 1.11.1 oddziela ulubione kanały od filmów i seriali. Wersja 1.11.0 dodaje ulubione kanały w Kanałach i kolejność w Top 10. Wersja 1.10.1 poprawia wygląd na projektorze Freestyle 1. gen. Wersja 1.10.0 dodaje synchronizację między telewizorem, iPhone'em i iPadem. Wersja 1.9.0 dodaje filtry, baner ze zwiastunem i zmianę dnia strzałkami. Wersja 1.8.0 dodaje przypomnienia z programu kanału, szybki powrót na górny pasek i lepsze wyszukiwanie obsady seriali. Wersja 1.7.0 dodaje też wcześniejsze programy i archiwum. Wersja 1.7.0 dodaje obejrzane, pomijanie czołówki, wygląd napisów i filmy z aktorem. Wersja 1.6.0 dodaje powrót do poprzedniego kanału i podobne tytuły. Wersja 1.5.0 łączy 1.3.0 (Sport) i 1.4.0 z drugiego czatu: wybór kategorii, jedna okładka na film, znaczek nowych odcinków i wyłącznik czasowy. Wersja 1.3.0 dodaje zakładkę Sport z przypomnieniami, zwiastuny, ścieżki dźwięku, napisy, przewijanie pilotem, EPG i rozdzielczość. Wersja 1.2.0 dodaje przycisk Wyjdź i oceny na miniaturkach (z serwera IPTV). Wersja 1.1.0 dodaje autoaktualizację, 1.0.2 Top 10, 1.0.1 dotyk. Autoaktualizacja potwierdzona na telewizorze. Trzeba jeszcze potwierdzić dotyk, odtwarzanie obrazu i Top 10.
