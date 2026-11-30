# mObywatel Challenge — Dziennik projektu, decyzji i zgłoszenia

> Dokument utworzony podczas projektowania i budowy rozszerzenia **mKrwiodawca / Legitymacja HDK** na bazie prototypu `mobywatel-ai` (30 listopada 2026 r.).

---

## 1. Zasady i wymagania konkursu `mObywatel Challenge` (z `https://mobywatel.ai/`)

- **Termin nadsyłania zgłoszeń:** 30 listopada 2026 r., godz. 23:59:59 czasu polskiego (`2026-11-30T23:00:00Z`).
- **Cel i poprzeczka:** Zbudować klikalny prototyp aplikacji mObywatel (cała aplikacja lub jedna sprawa załatwiona od początku do końca) lepszy od prototypu bazowego przygotowanego przez Janusza Cieszyńskiego — prostszy, wygodniejszy, bardziej dostępny albo załatwiający więcej spraw.
- **Wymagania techniczne:**
  - Interaktywny, **klikalny prototyp** umożliwiający przejście przez ekrany i sprawy (same grafiki, szkice, opis albo film nie wystarczą).
  - Udostępniony pod publicznym adresem `https://` **bez konieczności logowania** (do czasu ogłoszenia wyników; przed wysłaniem należy sprawdzić link w oknie prywatnym przeglądarki).
- **Wykorzystanie repozytorium bazowego i licencja:**
  - Dozwolone jest pobranie, modyfikacja i ulepszenie oficjalnego prototypu `mobywatel-ai`.
  - Kod (`.py`, `.ts`, `.html`, `.css`, słowniki, konfiguracje) jest na **licencji MIT**.
  - **Wyłączenia z MIT:** godło RP, nazwa, logo i oznaczenia mObywatela (`icon-mobywatel.svg`, `logo-mobywatel*`, `card-*`, `strip-*`, `mdowod-ekran.png`) oraz zdjęcia osób demonstracyjnych (`foto-*.jpg`) są w repozytorium wyłącznie w celach pokazowych. Nowa karta Legitymacji HDK została zaprojektowana od zera w oryginalnym SVG (`card-hdk.svg`, `strip-hdk.svg`).
- **Dodatkowo punktowane / mile widziane:**
  - Wykorzystanie polskich modeli językowych (**Bielik**, **PLLuM**) oraz polskich technologii — pole dedykowane w formularzu zgłoszeniowym.
- **Wyróżnienie:** Autorzy **10 najlepszych koncepcji** zaprezentują swoje projekty w **Sejmie Rzeczypospolitej Polskiej**. Prawa autorskie pozostają przy autorach.
- **Pola formularza zgłoszeniowego (`#zglos`):**
  1. Imię i nazwisko lub nazwa zespołu (`*`)
  2. E-mail (`*`)
  3. Miejscowość
  4. Zgłaszam jako (`Osoba prywatna` / `Zespół` / `Uczniowie lub studenci` / `Firma` / `Organizacja społeczna` / `Inne`)
  5. Tytuł koncepcji (`*`)
  6. Opis (`*`, 30–4000 znaków — jaki problem rozwiązujesz, dla kogo, co jest najważniejsze)
  7. Link do klikalnego prototypu (`*`, `https://...`, bez logowania)
  8. Dodatkowy link (np. repozytorium GitHub lub wideo)
  9. Polskie modele i technologie
  10. Strona www + zgody regulaminowe

---

## 2. Zapis procesu projektowego („Grilling” — Rundy 1–3 i decyzje końcowe)

### Teza przewodnia (Problem -> Rozwiązanie)
Największym problemem cyfryzacji krwiodawstwa w Polsce jest **rozbicie na 21 osobnych regionalnych centrów (RCKiK)** z własnymi systemami i portalami (np. MojaKrew w RCKiK Kraków, osobne portale w Raciborzu, Warszawie, Gdańsku itd.) oraz funkcjonowanie papierowych książeczek Legitymacji HDK/ZHDK. Dawca oddający krew poza swoim macierzystym centrum musi składać formalne wnioski o przekazanie danych między RCKiK-ami, aby zsumować litry do odznak ZHDK lub rozliczenia PIT.

**Rozwiązanie w mObywatelu:**
- mObywatel staje na froncie jako **jeden spójny, państwowy punkt dostępu** łączący dawcę z każdym RCKiK w Polsce — bezpieczny, ekonomiczny i obecny już w telefonach większości Polaków (co jednocześnie stanowi świetną promocję samego krwiodawstwa).
- Zamiast duplikować funkcje mojeIKP, mObywatel obsługuje tożsamość dawcy, uprawnienia, historię donacji ponad podziałami między centrami, stany zapasów krwi, rezerwację wizyt oraz cyfrowe zaświadczenia i wydawanie legitymacji.

### Kluczowe decyzje projektowe (Co wchodzi, a co świadomie wycinamy)

| Element | Decyzja | Uzasadnienie |
|---|---|---|
| **Program lojalnościowy / nagrody rzeczowe** | **Pominięty** | Niepotrzebne rozproszenie uwagi w aplikacji państwowej (inspiracja panelem RCKiK z wyłączeniem sklepu za punkty). |
| **Karta dokumentu w portfelu** | **Dodana jako „Legitymacja HDK” przed „mPrawo jazdy”** | Własny bordowo-karmazynowy wzór SVG inspirowany papierową legitymacją: zdjęcie, imię i nazwisko, wyraźna **grupa krwi** (np. `0 RhD+`), nr legitymacji i suma oddanej krwi. **Bez Fenotypu Rh i bez nazwy RCKiK wydającego** na awersie — liczy się jednolity, ogólnopolski dokument i grupa krwi. |
| **Nawigacja wewnątrz widoku HDK** | **Brak zakładek (tabs) — natywny wzorzec mObywatela** | Zamiast ciężkich zakładek: główny arkusz `.sheet` z `.bigcard`, 4 okrągłymi przyciskami akcji (`.quick`), czystymi kartami przeglądowymi oraz osobnymi podwidokami z nawigacją `< Legitymacja HDK`. |
| **Terminy donacji** | **4 składniki, oznaczenia szare / zielone z ptaszkiem** | `Krew pełna`, `Płytki krwi`, `Osocze`, `Granulocyty`. Gdy donacja możliwa: zielony znacznik z ptaszkiem (`Możesz oddać`). Gdy trwa karencja: spokojny szary znacznik (`Za X dni · DD.MM.RRRR`). Matematyka medyczna spójna z polskimi wytycznymi RCKiK (np. po krwi pełnej: 56 dni na krew pełną, 28 dni na osocze/płytki/granulocyty). |
| **Ulubione RCKiK i stany krwi** | **Karta zwijana (domyślnie zwinięta)** | Na głównym ekranie pokazuje ulubione RCKiK + poziom dla grupy krwi dawcy. Po rozwinięciu pozwala przełączać centra (Kraków, TO Wodzisław Śląski, Warszawa, Gdańsk, Lublin) i wyświetla poziomy wszystkich 8 grup krwi. |
| **Suma oddanej krwi + odznaki ZHDK** | **Zintegrowana karta z jednym paskiem postępu** | Pokazuje sumę oddanych składników w litrach (ponad podziałami między centrami) bezpośrednio z paskiem postępu do kolejnej odznaki (progi: M 6/12/18/20 L, K 5/10/15/20 L). |
| **Wizyty i wyniki badań** | **Odchudzony podwidok „Wizyty i wyniki”** | Kalendarz + jednolita lista donacji z różnych RCKiK (dowód na brak konieczności przenoszenia papierowych akt). Kliknięcie wizyty pokazuje szczegóły: **co 5. wizyta ma pełną 8-parametrową morfologię z zakresami norm, pozostałe tylko poziom hemoglobiny**. **Brak** przycisku „Wyjaśnij wyniki z asystentem” (mObywatel to nie aplikacja medyczna). |
| **Rezerwacja wizyty** | **Prosty przepływ z wyborem centrum i Face ID** | Wybór dowolnego RCKiK, składnika (z blokadą dat w okresie karencji), terminu i 3-punktowej szybkiej ankiety wstępnej + Face ID. Nowa wizyta od razu aktualizuje kalendarz i przypomnienia na ekranie głównym. |
| **Cyfrowe wydanie dokumentów i ulgi** | **Podwidok „Dokumenty i ulgi”** | Cyfrowe wydanie **Legitymacji ZHDK** oraz **Karty Grupy Krwi** (po spełnieniu progów, potwierdzone Face ID — odświeża wygląd karty na żywo), cyfrowe zaświadczenie do **PIT** (`130 zł/L` z rozbiciem na centra) oraz dla **pracodawcy (2 dni wolne)**, a także aktualna lista **darmowych leków dla ZHDK (uprawnienie ZK)** z przyciskiem skrótu **„Otwórz w mojeIKP”**. |
| **Easter egg & persony** | **Jan Wiśniewski (domyślny) + Marta Kowalska** | Jan (`0 RhD+`, `8,80 L`) ma w historii wspólną listę donacji z **RCKiK Kraków** i **TO Wodzisław Śląski (RCKiK Racibórz, ul. Radlińska 68)** — ostatnia donacja z pełną morfologią nr 20 odbyła się właśnie w Wodzisławiu Śląskim `26.10.2026`. Marta (`A RhD+`, `0,90 L`, 2 donacje) pokazuje ścieżkę początkującego dawcy (progi kobiece 5/10/15/20 L). |
| **Asystent AI i hosting** | **Tryb skryptowy na Vercel + pełna obsługa serwera Python (Bielik/PLLuM)** | Wersja publiczna działa bez logowania i bez kluczy API w trybie skryptowym na Vercel; serwer Python (`serwer/`) ma pełną obsługę narzędzi `krwiodawstwo`, `umow_donacje`, `wydaj_legitymacje_zhdk` pod OpenAI / Anthropic / lokalne Bielik & PLLuM. |

---

## 3. Gotowe materiały do formularza zgłoszeniowego (`https://mobywatel.ai/#zglos`)

### Proponowany tytuł koncepcji
**mKrwiodawca w mObywatelu — ogólnopolska integracja RCKiK i cyfrowa Legitymacja HDK**

### Proponowany opis (gotowy do wklejenia)
> Największą barierą w cyfryzacji honorowego krwiodawstwa w Polsce jest rozproszenie na 21 osobnych Regionalnych Centrów Krwiodawstwa i Krwiolecznictwa (RCKiK). Dawca, który odda krew w innym mieście (np. podczas wyjazdu), musi składać papierowe lub mailowe wnioski o przeniesienie danych między centrami, aby zsumować oddaną krew do odznaki ZHDK czy ulgi podatkowej PIT. Do tego dochodzą papierowe legitymacje HDK/ZHDK i brak jednego miejsca łączącego dawcę z aktualnymi potrzebami centrów.
>
> Nasz prototyp rozwiązuje ten problem, wprowadzając **jednolitą usługę Krwiodawstwo i cyfrową Legitymację HDK bezpośrednio w aplikacji mObywatel** — narzędziu, które ma już w telefonie większość Polaków. Poza wygodą samych dawców, obecność modułu w głównym portfelu dokumentów jest naturalną, ogólnopolską promocją idei oddawania krwi.
>
> **Co zostało zbudowane w klikalnym prototypie (na bazie mObywatela z asystentem AI):**
> 1. **Cyfrowa Legitymacja HDK** w głównym stosie dokumentów (obok mDowodu i mPrawa jazdy) z wyraźną grupą krwi, numerem legitymacji i łącznym litrażem — z możliwością weryfikacji przez Znak mObywatela.
> 2. **Spójny ponadregionalny rejestr donacji (demo na dwóch centrach):** przykładowy dawca (Jan Wiśniewski, `0 RhD+`, `8,80 L`) ma w jednej historii automatycznie połączone donacje z **RCKiK w Krakowie** oraz **Terenowego Oddziału w Wodzisławiu Śląskim (RCKiK Racibórz)** — bez ręcznego przekazywania dokumentacji.
> 3. **Terminy donacji i stany magazynowe RCKiK:** przejrzyste odliczanie karencji dla 4 składników (krew pełna, płytki, osocze, granulocyty) w oparciu o aktualne interwały medyczne oraz zwijany podgląd stanów krwi w wybranym centrum (z możliwością przełączania RCKiK).
> 4. **Zintegrowany licznik oddanej krwi i odznak ZHDK** (z uwzględnieniem ustawowych progów dla mężczyzn 6/12/18/20 L i kobiet 5/10/15/20 L — widocznych po przełączeniu osoby w pokazie na Martę).
> 5. **Kalendarz wizyt, wyniki badań i umawianie donacji:** po kliknięciu wizyty widoczna jest hemoglobina (lub pełna 8-parametrowa morfologia co 5. donację), bez wchodzenia w rolę aplikacji medycznej. Rezerwacja nowej wizyty w dowolnym RCKiK kończy się potwierdzeniem Face ID i od razu trafia do kalendarza oraz przypomnień na ekranie głównym.
> 6. **Cyfrowe wydawanie dokumentów, zaświadczenia i leki ZK:** 1-kliknięciem (Face ID) można cyfrowo wydać zdobytą legitymację **ZHDK III stopnia** oraz **Kartę Grupy Krwi** (karta aktualizuje się na żywo), pobrać cyfrowe zaświadczenie zbiorcze do **PIT** (ulga `130 zł/L` zsumowana ze wszystkich RCKiK) lub dla pracodawcy (2 dni wolne), a także sprawdzić aktualną listę bezpłatnych leków dla ZHDK (uprawnienie ZK) ze skrótem do **mojeIKP**.
> 7. **Asystent konwersacyjny** (w wersji przeglądarkowej scenariusze skryptowe bez logowania, a w repozytorium pełna integracja z narzędziami w Pythonie gotowa m.in. pod Bielika / PLLuM): odpowiada na pytania o termin kolejnej donacji, umawia wizytę, generuje podsumowanie do PIT i wydaje cyfrową legitymację ZHDK.
>
> **Dla kogo:** dla obecnych honorowych dawców krwi (koniec z papierowymi książeczkami i transferami między RCKiK), dla urzędów/pracodawców (szybka weryfikacja uprawnień ZHDK/2 dni wolnych) oraz dla potencjalnych nowych dawców, którzy widzą potrzebę oddania krwi swojej grupy wprost na ekranie głównym mObywatela.

### Pole „Polskie modele i technologie”
`Angular 22 + Bun, Python (biblioteka standardowa), gotowe narzędzia asystenta (krwiodawstwo, umow_donacje, wydaj_legitymacje_zhdk) kompatybilne z API OpenAI Chat Completions pod polskie modele Bielik i PLLuM (PROVIDER=zgodny).`

### Checklist przed wysłaniem formularza
- [ ] Wdrożyć na Vercel i skopiować publiczny link `https://...`
- [ ] Otworzyć link w oknie prywatnym (incognito) — potwierdzić, że ładuje się od razu bez logowania (domyślnie jako Jan Wiśniewski)
- [ ] Przeklikać: Legitymacja HDK → rozwinięcie RCKiK → Wizyty i wyniki (kliknąć wizytę #20 w Wodzisławiu Śląskim z pełną morfologią i #19 w Krakowie z samą hemoglobiną) → Umów donację (Face ID) → Dokumenty i ulgi (wydać ZHDK III z Face ID, sprawdzić PIT i leki ZK + mojeIKP) → Asystent + przełącznik osoby na Martę
- [ ] Wysłać formularz na `https://mobywatel.ai/#zglos` przed **30.11.2026, 23:59 CET**.
