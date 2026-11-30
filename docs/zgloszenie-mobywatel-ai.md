# Zgłoszenie projektu — `https://mobywatel.ai/#zglos`

## Tytuł koncepcji

mDawca Krwi w mObywatelu — ogólnopolska integracja RCKiK i cyfrowa legitymacja HDK

---

## Opis

Największą barierą w cyfryzacji honorowego krwiodawstwa w Polsce jest rozbicie na 21 osobnych Regionalnych Centrów Krwiodawstwa i Krwiolecznictwa (RCKiK) z osobnymi portalami i systemami oraz nadal funkcjonujące papierowe książeczki HDK/ZHDK. 
Jeśli dawca odda krew w innym centrum (np. podczas wyjazdu albo przeprowadzki), musi składać wnioski o przeniesienie danych między centrami, żeby zsumować litry do odznaki ZHDK. 
Do tego dochodzą papierowe zaświadczenia dla pracodawcy, wycieczki do różnych RCKiK po zaświadczenia do ulgi z podatku PIT i brak jednego, spójnego miejsca, które łączy dawcę z placówkami w całym kraju.

Rozwiązanie:
mDawca Krwi staje się jednym, ogólnopolskim punktem dostępu dla krwiodawców — bez budowania kolejnej osobnej aplikacji. Obecność dokumentu mDawca Krwi w portfelu, który ma już w telefonie większość Polaków, nie tylko znosi bariery administracyjne, ale też naturalnie promuje krwiodawstwo i ułatwia pierwszą donację nowym osobom. Projekt świadomie nie dubluje funkcji mojeIKP i nie wchodzi w rolę aplikacji medycznej (brak „sklepu z punktami” i interpretacji wyników przez AI).

Co działa w klikalnym prototypie (rozbudowa podanego prototypu mObywatela z asystentem AI):
1. Dokument „mDawca Krwi” w głównym portfelu : wzór z wyraźną grupą krwi, numerem legitymacji i sumą oddanej krwi (bez nazwy jednego RCKiK na awersie), z weryfikacją przez Znak mObywatela.
2. Ponadregionalna historia donacji bez przenoszenia akt: w podwidoku „Wizyty i wyniki” przykładowy dawca (Jan Wiśniewski) ma w jednej liście połączone donacje z RCKiK w Krakowie i w RCKiK Racibórzu, z filtrami po dacie, składniku i centrum.
3. Wyniki badań i cyfrowe zaświadczenie do pracy: każda wizyta pokazuje hemoglobinę na tle normy lub pełną 8-parametrową morfologię. Z poziomu wizyty można jednym kliknięciem wygenerować zaświadczenie dla pracodawcy z kodem weryfikacji.
4. Kalkulator karencji i umawianie wizyt w dowolnym RCKiK: na ekranie dokumentu widać gotowość do oddania 4 składników (krew pełna, płytki, osocze, granulocyty) według aktualnych interwałów medycznych. Rezerwacja pozwala wyszukać dowolne centrum w Polsce, wybrać dostępny termin, przejść 4-punktowe sprawdzenie wstępne i potwierdzić wizytę Face ID - termin od razu pojawia się na karcie i w przypomnieniach na ekranie głównym (z możliwością odwołania).
5. Asystent konwersacyjny AI: sprawdza terminy donacji i stany krwi w RCKiK, umawia wizytę, przygotowuje zbiorcze podsumowanie do ulgi PIT, informuje o progach ZHDK i lekach ZK, a osobom niebędącym jeszcze dawcami (np. Kacprowi) pokazuje ścieżkę pierwszej donacji.

Dla kogo?
Dla obecnych honorowych dawców krwi (koniec z papierową książeczką i transferami między RCKiK), dla pracodawców (szybka weryfikacja zwolnienia), a także dla przyszłych dawców, którzy dostają prostą ścieżkę pierwszej donacji w aplikacji, z której już korzystają na co dzień.

---

## Polskie modele i technologie

Frontend przepisany do Angulara (standalone components, signals, zoneless) + Bun; backend w Pythonie (biblioteka standardowa) z dedykowanymi narzędziami asystenta (krwiodawstwo, umow_donacje, wydaj_legitymacje_zhdk) kompatybilnymi z API OpenAI Chat Completions pod polskie modele Bielik i PLLuM (PROVIDER=zgodny).
