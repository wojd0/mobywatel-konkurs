import { Service, inject } from '@angular/core';
import { dayDate, daysFromNow, hourMinute } from '../../../core/time/format';
import { ChatStore } from '../chat/chat-store';
import { RCKIK_CENTERS, STOCK_META, ZK_MEDICINES } from '../data/blood-donor.data';
import { DocumentId, Row, TileKey } from '../models/person.model';
import { BloodDonorStore, formatIsoDatePl, formatLitersPl } from '../state/blood-donor-store';
import { Persona } from '../state/persona';
import { PhoneUi } from '../state/phone-ui';
import { ZnakTransfer } from '../znak/znak-transfer';
import { matchScriptTopic } from './script-router';

interface WalletLoss {
  pj: boolean;
  kdr: boolean;
  cards: boolean;
}

@Service({ autoProvided: false })
export class ScriptScenarios {
  private readonly chat = inject(ChatStore);
  private readonly persona = inject(Persona);
  private readonly donor = inject(BloodDonorStore);
  private readonly ui = inject(PhoneUi);
  private readonly znak = inject(ZnakTransfer);
  private readonly state = { zastrz: false, zab: false, uniew: false };
  private loss: WalletLoss | null = null;

  route(text: string): unknown {
    const pending = this.chat.pending;
    if (pending) {
      this.chat.pending = null;
      return pending(text);
    }
    const topic = matchScriptTopic(text);
    switch (topic.kind) {
      case 'doc':
        return this.docShow(topic.doc);
      case 'dowodWaz':
        return this.dowodWaz();
      case 'pesel':
        return this.pesel();
      case 'znaleziony':
        return this.znaleziony();
      case 'portfel':
        return this.portfel();
      case 'stluczka':
        return this.stluczka();
      case 'auto':
        return this.auto();
      case 'dziecko':
        return this.dziecko();
      case 'sms':
        return this.sms();
      case 'punkty':
        return this.punkty();
      case 'letter':
        return this.letter();
      case 'oc':
        return this.oc();
      case 'bloodWhen':
        return this.bloodWhen();
      case 'bloodBook':
        return this.bloodBook();
      case 'bloodCert':
        return this.bloodCert();
      case 'bloodZhdk':
        return this.bloodZhdk();
      case 'pay':
        return this.pay();
      case 'kdr':
        return this.kdr();
      case 'todo':
        return this.todo();
      case 'fallback':
        return this.fallback();
    }
  }

  runTile(key: TileKey): unknown {
    switch (key) {
      case 'letter':
        return this.letter();
      case 'oc':
        return this.oc();
      case 'blood':
        return this.bloodWhen();
      case 'pay':
        return this.pay();
      case 'renew':
        return this.renew();
      case 'todo':
        return this.todo();
    }
  }

  async portfel(): Promise<void> {
    await this.chat.say('Przykro mi. Najpierw zadbajmy, żeby nikt nie użył Twoich dokumentów. Co było w portfelu?');
    this.chat.multi(['Dowód osobisty', 'Prawo jazdy', 'Karty płatnicze', 'Karta Dużej Rodziny'], async (selected) => {
      const dowod = selected.includes('Dowód osobisty');
      this.loss = {
        pj: selected.includes('Prawo jazdy'),
        kdr: selected.includes('Karta Dużej Rodziny'),
        cards: selected.includes('Karty płatnicze'),
      };
      if (!dowod) {
        await this.rest();
        await this.finish();
        return;
      }
      await this.block();
    });
  }

  async block(): Promise<void> {
    await this.chat.say('Zastrzegę dowód w bankach i zablokuję go na 14 dni. Jeśli portfel się znajdzie, odblokujesz go tutaj.');
    await this.chat.confirmCard({
      icon: 'shield',
      title: 'Zastrzeżenie i blokada dowodu',
      source: 'System Dokumenty Zastrzeżone (ZBP), Rejestr Dowodów Osobistych',
      rows: [['Dowód osobisty', 'ABC 123456'], ['Zastrzeżenie', 'w bankach'], ['Blokada', 'do ' + daysFromNow(14)]],
      note: 'Banki i operatorzy od razu zobaczą, że dowód jest zastrzeżony. Zastrzeżenie i blokadę cofniesz tutaj. Jeśli w ciągu 14 dni nie odblokujesz dowodu, zostanie unieważniony.',
      label: 'Zastrzeż i zablokuj',
      then: async () => {
        this.state.zastrz = true;
        this.state.zab = true;
        await this.chat.result({ title: 'Dowód zastrzeżony i zablokowany', source: 'godz. ' + hourMinute(), rows: [['Zastrzeżenie', 'w bankach'], ['Blokada', 'do ' + daysFromNow(14)]] });
        await this.rest();
        await this.finish();
      },
    });
  }

  async rest(): Promise<void> {
    const loss = this.loss ?? { pj: false, kdr: false, cards: false };
    this.loss = null;
    if (loss.pj) {
      await this.chat.say('Prawa jazdy nie zastrzeżesz w aplikacji. Utratę zgłosisz razem z wnioskiem o wtórnik przez ePUAP albo w wydziale komunikacji, opłata 100 zł.');
    }
    if (loss.kdr) {
      await this.chat.say('Karta Dużej Rodziny w telefonie działa dalej. Duplikat karty plastikowej zamówisz w gminie za 16 zł.');
    }
    if (loss.cards) {
      await this.cards();
    }
  }

  async finish(): Promise<void> {
    if (this.state.uniew) {
      await this.chat.say('Co dalej?');
      this.chat.chips([
        { label: 'Wniosek o nowy dowód', go: () => this.renew('utrata') },
        { label: 'Na razie wystarczy', go: () => this.chat.say('Gotowe. Zaświadczenie o utracie znajdziesz w skrzynce e-Doręczeń.') },
      ]);
      return;
    }
    if (!this.state.zab) {
      await this.chat.say('Gotowe.');
      return;
    }
    await this.chat.say('Blokada nie zastrzega PESEL. Chcesz zastrzec go osobno?');
    this.chat.chips([
      { label: 'Zastrzeż PESEL', go: () => this.pesel(() => this.finishLater()) },
      { label: 'Unieważnij dowód na stałe', go: () => this.invalidate() },
      { label: 'Na razie wystarczy', go: () => this.finishLater() },
    ]);
  }

  async finishLater(): Promise<void> {
    await this.chat.say('Gotowe. Jeśli portfel się nie znajdzie, unieważnię dowód i złożysz wniosek o nowy. Jeśli się znajdzie, napisz „znalazłam portfel”.');
  }

  async invalidate(): Promise<void> {
    await this.chat.say('Unieważnię dowód na stałe. Tego nie da się cofnąć, a PESEL zastrzeże się wtedy sam.');
    await this.chat.confirmCard({
      icon: 'shield',
      title: 'Unieważnienie dowodu',
      source: 'Rejestr Dowodów Osobistych',
      rows: [['Dowód osobisty', 'ABC 123456'], ['Unieważnienie', 'na stałe']],
      note: 'Unieważnienia nie da się cofnąć, nawet gdy dokument się znajdzie. Twój PESEL zostanie zastrzeżony automatycznie. Zaświadczenie o utracie przyjdzie do skrzynki e-Doręczeń, ważne do 2 miesięcy, ale nie jest dokumentem tożsamości.',
      label: 'Unieważnij',
      then: async () => {
        this.state.uniew = true;
        this.state.zab = false;
        await this.chat.result({ title: 'Dowód unieważniony', source: 'Rejestr Dowodów Osobistych, godz. ' + hourMinute(), rows: [['Dowód osobisty', 'unieważniony'], ['PESEL', 'zastrzeżony z urzędu']] });
        await this.chat.say('Jeśli ktoś go ukradł, zgłoś kradzież na policji.');
        await this.finish();
      },
    });
  }

  async znaleziony(): Promise<void> {
    if (this.state.uniew) {
      await this.chat.say('Ten dowód jest już unieważniony i nie da się go przywrócić. Oddaj go w dowolnym urzędzie gminy. Nowy wniosek złożysz tutaj.');
      this.chat.chips([{ label: 'Wniosek o nowy dowód', go: () => this.renew('utrata') }]);
      return;
    }
    if (!this.state.zastrz && !this.state.zab) {
      await this.chat.say('Świetnie. Dowód nie był zastrzeżony ani zablokowany, więc nic nie trzeba cofać.');
      return;
    }
    await this.chat.confirmCard({
      icon: 'shield',
      title: 'Odblokowanie dowodu',
      source: 'System Dokumenty Zastrzeżone, Rejestr Dowodów Osobistych',
      rows: [
        ['Dowód osobisty', 'ABC 123456'],
        ...(this.state.zastrz ? ([['Zastrzeżenie w bankach', 'cofnę']] as const) : []),
        ...(this.state.zab ? ([['Blokada', 'cofnę']] as const) : []),
      ],
      note: 'Cofniesz tylko zastrzeżenie zrobione w aplikacji. Zastrzeżenie z banku cofniesz w banku.',
      label: 'Odblokuj dowód',
      then: async () => {
        this.state.zastrz = false;
        this.state.zab = false;
        await this.chat.result({ title: 'Dowód odblokowany', source: 'godz. ' + hourMinute(), rows: [['Dowód osobisty', 'ważny, możesz go używać']] });
      },
    });
  }

  async cards(after?: boolean): Promise<void> {
    await this.chat.say(
      (after ? 'Zostały karty płatnicze. ' : '') +
        'Kart nie zastrzegę za Ciebie, zrobi to bank. Najszybciej w aplikacji banku albo pod numerem <b>+48 828 828 828</b>, jeśli Twój bank jest w systemie Zastrzegam.pl. Zastrzeżonej karty nie da się odblokować, bank wyda nową.',
    );
  }

  async pesel(next?: () => unknown): Promise<void> {
    if (this.state.uniew) {
      await this.chat.say('Twój PESEL jest już zastrzeżony z urzędu, bo dowód został unieważniony.');
      return;
    }
    await this.chat.confirmCard({
      icon: 'shield',
      title: 'Zastrzeżenie numeru PESEL',
      source: 'Rejestr Zastrzeżeń PESEL',
      rows: [['PESEL', '910714•••65'], ['Od', 'teraz'], ['Do', 'do odwołania']],
      note: 'Bank czy firma pożyczkowa muszą sprawdzić zastrzeżenie przed udzieleniem kredytu. Do lekarza, apteki czy urzędu pójdziesz jak dotąd. Czasowe odblokowanie zrobisz tutaj w kilka sekund.',
      label: 'Zastrzeż PESEL',
      then: async () => {
        await this.chat.result({ title: 'PESEL zastrzeżony', source: 'Rejestr Zastrzeżeń PESEL', rows: [['Status', 'zastrzeżony od ' + hourMinute()], ['Historia sprawdzeń', 'zobaczysz tutaj, kto i kiedy sprawdzał']] });
        if (typeof next === 'function') {
          await next();
        }
      },
    });
  }

  async renew(reason?: string): Promise<void> {
    const why = reason === 'utrata' ? 'utrata dowodu' : 'kończy się ważność';
    await this.chat.say('Wniosek wyślę stąd, ale w ciągu 30 dni musisz pójść do urzędu na odciski palców. Dowód odbierzesz tam osobiście.');
    await this.chat.confirmCard({
      icon: 'id',
      title: 'Wniosek o dowód osobisty',
      source: 'Rejestr PESEL, Rejestr Dowodów Osobistych',
      rows: [
        ['Wnioskodawczyni', 'Marta Kowalska'],
        ['Powód', why],
        ['Zdjęcie', 'z aparatu, urząd może poprosić o inne'],
        ['Urząd', 'Urząd Dzielnicy Mokotów'],
        ['Wizyta w urzędzie', 'do ' + daysFromNow(30) + ', odciski palców i podpis'],
        ['Opłata', 'bezpłatnie'],
      ],
      label: 'Podpisz i wyślij',
      then: async () => {
        await this.chat.result({
          title: 'Wniosek złożony',
          source: 'Twoje sprawy',
          rows: [
            ['Numer wniosku', 'DO/2026/104 552'],
            ['Teraz', 'idź do urzędu do ' + daysFromNow(30).slice(0, 5) + ', odciski palców i podpis'],
            ['Gotowy', 'do 30 dni od wizyty'],
            ['Odbiór', 'osobiście w tym samym urzędzie'],
          ],
        });
        await this.chat.say('Przypomnieć Ci o wizycie w urzędzie?');
        this.chat.chips([
          { label: 'Przypomnij o wizycie', go: () => this.chat.result({ title: 'Przypomnienie ustawione', rows: [['Kiedy', daysFromNow(23) + ', 9:00']] }) },
          { label: 'Na razie nie' },
        ]);
      },
    });
  }

  async stluczka(): Promise<void> {
    await this.chat.say('Najpierw najważniejsze: czy ktoś jest ranny?');
    this.chat.chips([
      {
        label: 'Tak',
        go: () => this.chat.info({ icon: 'alert', tone: 'warn', title: 'Zadzwoń pod 112', body: 'Przy rannych nie spisujemy oświadczenia. Zadbaj o bezpieczeństwo, włącz światła awaryjne i ustaw trójkąt.' }),
      },
      { label: 'Nie, nikt nie jest ranny', go: () => this.collision() },
    ]);
  }

  async collision(): Promise<void> {
    await this.chat.say('Dobrze. mStłuczka zadziała, jeśli oboje macie mObywatela, oba auta mają polską rejestrację i zgadzacie się, kto zawinił. Pokażę Twój znak, a drugi kierowca zeskanuje go w swoim mObywatelu i przekaże Ci swoje dane.');
    await this.chat.sleep(500);
    void this.znak.receive({ cel: 'mstluczka' }).then(async () => {
      await this.chat.say('Mam dane obu stron z CEPiK i rejestru PESEL.');
      await this.chat.info({
        icon: 'car',
        title: 'Uczestnicy zdarzenia',
        source: 'CEPiK, rejestr PESEL, lokalizacja: ul. Puławska 145, Warszawa',
        rows: [['Ty', 'Toyota Corolla, WX 4521K, OC Warta'], ['Drugi kierowca', 'Piotr Nowak, Skoda Octavia, WPI 22R31, OC PZU']],
      });
      await this.chat.say('Kto spowodował zdarzenie?');
      this.chat.chips([
        { label: 'Drugi kierowca', go: () => this.collisionDetails('Piotr Nowak, WPI 22R31', true) },
        { label: 'Ja', go: () => this.collisionDetails('Marta Kowalska, WX 4521K', false) },
        { label: 'Nie jesteśmy zgodni', go: () => this.chat.say('Wtedy mStłuczka nie zadziała. Wezwij policję pod numer <b>112</b>. Dane obu pojazdów mam zapisane, przekażę je funkcjonariuszom.') },
      ]);
    });
  }

  async collisionDetails(culprit: string, injured: boolean): Promise<void> {
    await this.chat.say('Co się stało? Wybierz albo opisz własnymi słowami.');
    const finish = async (description: string) => {
      await this.chat.say('Dodaj zdjęcia uszkodzeń, dołączę je do oświadczenia.');
      this.chat.chips([
        {
          label: 'Dodaj 3 zdjęcia',
          say: '📷 3 zdjęcia',
          go: async () => {
            await this.chat.confirmCard({
              icon: 'doc',
              title: 'Oświadczenie o zdarzeniu drogowym',
              source: 'mStłuczka, CEPiK, rejestr PESEL',
              rows: [
                ['Data', dayDate() + ', ' + hourMinute()],
                ['Miejsce', 'ul. Puławska 145, Warszawa'],
                ['Sprawca', culprit],
                ['Okoliczności', description],
                ['Zdjęcia', '3'],
                ['Potwierdzenie', 'obie strony w mObywatelu'],
              ],
              note: 'Dostaniecie oboje PDF z pieczęcią elektroniczną ministra cyfryzacji.',
              label: 'Potwierdź oświadczenie',
              then: async () => {
                await this.chat.result({ title: 'Oświadczenie potwierdzone', source: 'Zapisane w mStłuczce', rows: [['Numer', 'mS/2026/88 410'], ['PDF', 'u obu kierowców']] });
                if (!injured) {
                  await this.chat.say('Szkodę zgłosi drugi kierowca do Twojego ubezpieczyciela. Oświadczenie już ma.');
                  return;
                }
                await this.chat.say('Zgłosić szkodę do ubezpieczyciela sprawcy? Przekażę oświadczenie i zdjęcia.');
                this.chat.chips([
                  {
                    label: 'Zgłoś szkodę',
                    go: () =>
                      this.chat.result({
                        title: 'Szkoda zgłoszona',
                        source: 'Przekazane do ubezpieczyciela',
                        rows: [['Numer szkody', '2026/11/553 017'], ['Dalej', 'ubezpieczyciel potwierdzi i zacznie likwidację w 7 dni'], ['Wypłata', 'zwykle do 30 dni']],
                      }),
                  },
                  { label: 'Nie teraz' },
                ]);
              },
            });
          },
        },
      ]);
    };
    this.chat.chips(['Cofał z miejsca parkingowego', 'Nie zachował odstępu', 'Wymusił pierwszeństwo'].map((option) => ({ label: option, go: () => finish(option) })));
    this.chat.pending = (text) => finish(text);
  }

  async auto(): Promise<void> {
    await this.chat.say('Sprawdzę historię auta, OC i badania. Potrzebuję numeru rejestracyjnego, VIN i daty pierwszej rejestracji. Najprościej zrób zdjęcie dowodu rejestracyjnego.');
    this.chat.chips([
      { label: 'Zrób zdjęcie dowodu rejestracyjnego', say: '📷 zdjęcie dowodu rejestracyjnego', go: () => this.autoPhoto() },
      { label: 'WE 4K221', go: () => this.autoPlate() },
    ]);
    this.chat.pending = () => this.autoPlate();
  }

  async autoPlate(): Promise<void> {
    await this.chat.say('Do historii pojazdu potrzebuję jeszcze VIN i daty pierwszej rejestracji. Poproś sprzedającego o zdjęcie dowodu rejestracyjnego.');
    this.chat.chips([{ label: 'Mam zdjęcie dowodu rejestracyjnego', say: '📷 zdjęcie dowodu rejestracyjnego', go: () => this.autoPhoto() }]);
  }

  async autoPhoto(): Promise<void> {
    await this.chat.say('Odczytałem: <b>WE 4K221</b>, VIN WVWZZZAUZKW118204, pierwsza rejestracja 14.03.2019. Sprawdzam historię pojazdu i bazę UFG.');
    await this.chat.info({
      icon: 'car',
      title: 'Volkswagen Golf 1.5 TSI, 2019',
      source: 'Historia pojazdu (CEPiK), UFG',
      rows: [
        ['Właściciele', '3, ostatnia zmiana 08.2026'],
        ['OC', 'ważne do 02.2027'],
        ['Badanie techniczne', 'ważne do 05.2027'],
        ['Szkoda istotna', '1 (2022), zgłosił ubezpieczyciel'],
        ['Kradzież, wyrejestrowanie', 'brak'],
      ],
      flag: 'Przebieg się nie zgadza: w 2024 r. 112 300 km, w 2025 r. 87 400 km. Możliwe cofnięcie licznika.',
    });
    await this.chat.say('Zapytaj sprzedającego o różnicę w przebiegu. Coś jeszcze?');
    this.chat.chips([
      {
        label: 'Ile zapłacę PCC?',
        go: () =>
          this.chat.say('Podatek PCC to 2% wartości rynkowej auta. Przy wartości 62 000 zł wyjdzie <b>1 240 zł</b>, płatne w 14 dni od umowy. Nie płacisz go, gdy kupujesz od firmy na fakturę. PCC-3 złożę tutaj, w e-Urzędzie Skarbowym.'),
      },
      {
        label: 'Przygotuj umowę kupna-sprzedaży',
        go: async () => {
          await this.chat.say('Przygotuję umowę. Podpiszecie ją oboje w mObywatelu, podpisem zaufanym albo osobistym. Potem złożysz tutaj PCC-3, a auto zarejestrujesz w wydziale komunikacji w ciągu 30 dni. Tablice i dowód rejestracyjny odbierzesz w urzędzie.');
          await this.chat.confirmCard({
            icon: 'doc',
            title: 'Umowa kupna-sprzedaży pojazdu',
            source: 'CEPiK, rejestr PESEL',
            rows: [
              ['Pojazd', 'VW Golf, WE 4K221'],
              ['Sprzedający', 'Marek Zieliński'],
              ['Kupująca', 'Marta Kowalska'],
              ['Cena', '62 000 zł'],
              ['Podpis', 'podpis zaufany lub osobisty, Twój i sprzedającego'],
            ],
            label: 'Wyślij do podpisu',
            then: () =>
              this.chat.result({ title: 'Umowa wysłana do sprzedającego', source: 'Czeka na podpis sprzedającego', rows: [['Dalej', 'PCC-3 w 14 dni, tutaj'], ['Rejestracja', 'w wydziale komunikacji w 30 dni']] }),
          });
        },
      },
    ]);
  }

  async dziecko(): Promise<void> {
    await this.chat.say('Gratulacje! Na zgłoszenie urodzenia masz 21 dni od wystawienia karty urodzenia. Zrobimy to teraz. Jak dziecko będzie miało na imię?');
    this.chat.chips([
      { label: 'Helena', go: () => this.birth('Helena') },
      { label: 'Ignacy', go: () => this.birth('Ignacy') },
      {
        label: 'Wpiszę sama',
        go: async () => {
          await this.chat.say('Napisz imię poniżej. Najwyżej dwa imiona, w pełnej formie, nie zdrobnienie.');
          this.chat.pending = (text) => this.birth(text.trim());
          this.ui.focusInput();
        },
      },
    ]);
    this.chat.pending = (text) => this.birth(text.trim());
  }

  async birth(name: string): Promise<void> {
    const formatted = name.charAt(0).toUpperCase() + name.slice(1);
    const female = /a$/i.test(formatted);
    await this.chat.say('Sprawdź dane. Szpital przekazuje kartę urodzenia prosto do USC.');
    await this.chat.confirmCard({
      icon: 'baby',
      title: 'Zgłoszenie urodzenia dziecka',
      source: 'Rejestr PESEL, USC',
      rows: [
        ['Dziecko', formatted + ' ' + (female ? 'Kowalska' : 'Kowalski')],
        ['Data urodzenia', '16.10.2026'],
        ['Miejsce', 'Szpital Bielański, Warszawa'],
        ['Drugi rodzic', 'Tomasz Kowalski'],
        ['Zameldowanie', 'ul. Kwiatowa 12, Warszawa'],
        ['Odpis aktu', 'elektronicznie, do skrzynki'],
        ['Termin', '21 dni od wystawienia karty urodzenia'],
        ['Opłata', 'bezpłatnie'],
      ],
      label: 'Podpisz i wyślij',
      then: async () => {
        await this.chat.result({
          title: 'Zgłoszenie wysłane do USC',
          source: 'Twoje sprawy',
          rows: [
            ['Status', 'zgłoszenie wysłane do USC'],
            ['PESEL i akt', 'zwykle następnego dnia roboczego'],
            ['Odpis skrócony aktu', 'bezpłatnie, do Twojej skrzynki'],
            ['Ubezpieczenie zdrowotne', 'zgłosi pracodawca (ZUS ZCNA), przekaż mu PESEL dziecka w ciągu 7 dni'],
          ],
        });
        await this.chat.say('Mogę też złożyć wniosek o 800+ i o Kartę Dużej Rodziny dla ' + (female ? 'córki' : 'syna') + '.');
        this.chat.chips([
          {
            label: 'Złóż wniosek o 800+',
            go: () =>
              this.chat.confirmCard({
                icon: 'coin',
                title: 'Wniosek o świadczenie 800+',
                source: 'ZUS, rejestr PESEL',
                rows: [
                  ['Dziecko', formatted],
                  ['Kwota', '800 zł miesięcznie'],
                  ['Od kiedy', 'od dnia urodzenia, jeśli wyślesz w ciągu 3 miesięcy'],
                  ['Okres', 'do 31.05.2027, potem nowy wniosek od 1 lutego'],
                  ['Konto do wypłaty', 'PL •• 4412'],
                ],
                label: 'Wyślij do ZUS',
                then: () =>
                  this.chat.result({ title: 'Wniosek wysłany do ZUS', rows: [['Odpowiedź', 'na Twoje konto w eZUS, zwykle w ciągu miesiąca'], ['Wypłata', 'z wyrównaniem od dnia urodzenia']] }),
              }),
          },
          {
            label: 'Karta Dużej Rodziny',
            go: () =>
              this.chat.confirmCard({
                icon: 'doc',
                title: 'Wniosek o Kartę Dużej Rodziny',
                source: 'Emp@tia, Urząd m.st. Warszawy',
                rows: [['Dla', formatted], ['Rodzaj', 'karta w mObywatelu'], ['Karty dzieci w Twoim mObywatelu', 'tak'], ['Opłata', 'bezpłatnie']],
                label: 'Podpisz i wyślij',
                then: () =>
                  this.chat.result({ title: 'Wniosek wysłany do gminy', source: 'Emp@tia', rows: [['Karta dziecka', 'w portfelu po przyznaniu przez gminę'], ['Karta plastikowa', 'odbiór w urzędzie, dostaniesz SMS']] }),
              }),
          },
        ]);
      },
    });
  }

  async todo(): Promise<void> {
    await this.chat.say('Oto, co czeka na Ciebie:');
    const allTiles = [
      ...this.donor.bookedAppointmentTiles(),
      ...this.persona.person.tiles,
    ];
    await this.chat.card({
      type: 'todo',
      title: 'Do załatwienia',
      source: 'Skrzynka, ePłatności, CEPiK, RCKiK',
      entries: allTiles.map((tile) => ({
        title: tile.h,
        detail: tile.d,
        action: tile.k === 'pay' ? 'Zapłać' : tile.k === 'blood' ? 'Sprawdź' : 'Otwórz',
        open: () => this.runTile(tile.k),
      })),
    });
  }

  async letter(): Promise<void> {
    await this.chat.info({
      icon: 'mail',
      title: 'Wezwanie do złożenia wyjaśnień',
      source: 'e-Doręczenia, Urząd Skarbowy Warszawa-Mokotów, odebrane 17.10',
      body: 'Urząd prosi o udokumentowanie ulgi termomodernizacyjnej z zeznania PIT-37 za 2025 r. za dom jednorodzinny przy ul. Kwiatowej 12. Wymagane są faktury za materiały i usługi. Termin: <b>7 dni</b> od odebrania. 24.10 to sobota, więc masz czas do poniedziałku 26.10.',
    });
    await this.chat.say('W Twoich plikach są 3 faktury za docieplenie z 2025 r. Przygotować odpowiedź z załącznikami?');
    this.chat.chips([
      {
        label: 'Przygotuj odpowiedź',
        go: async () => {
          await this.chat.info({
            icon: 'doc',
            title: 'Szkic odpowiedzi',
            body: 'W odpowiedzi na wezwanie z dnia 16.10.2026 przekazuję faktury dokumentujące wydatki na termomodernizację domu jednorodzinnego przy ul. Kwiatowej 12, objęte ulgą w zeznaniu PIT-37 za 2025 r.<br><br>Załączniki: FV 2025/03/118, FV 2025/04/022, FV 2025/05/301.',
          });
          await this.chat.confirmCard({
            icon: 'mail',
            title: 'Wysyłka przez e-Doręczenia',
            source: 'Do: US Warszawa-Mokotów',
            rows: [['Załączniki', '3 faktury (PDF)'], ['Podpis', 'podpis zaufany']],
            label: 'Podpisz i wyślij',
            then: () => this.chat.result({ title: 'Pismo doręczone', source: 'e-Doręczenia, dowód otrzymania', rows: [['Dowód otrzymania', 'godz. ' + hourMinute()], ['Sprawa', 'w Twoich sprawach']] }),
          });
        },
      },
      { label: 'Później' },
    ]);
  }

  async oc(): Promise<void> {
    await this.chat.info({
      icon: 'car',
      title: 'OC: Toyota Corolla, WX 4521K',
      source: 'UFG, CEPiK',
      rows: [['Ubezpieczyciel', 'Warta'], ['Koniec okresu', '29.10.2026']],
      note: 'Umowa OC zwykle przedłuża się sama na kolejny rok, jeśli jej nie wypowiesz. Sprawdź to u ubezpieczyciela.',
    });
    await this.chat.say('Przypomnieć Ci kilka dni przed terminem?');
    this.chat.chips([
      { label: 'Przypomnij 25.10', go: () => this.chat.result({ title: 'Przypomnienie ustawione', rows: [['Kiedy', '25.10.2026, 9:00']] }) },
      { label: 'Nie trzeba' },
    ]);
  }

  async pay(): Promise<void> {
    await this.chat.confirmCard({
      icon: 'coin',
      title: 'Podatek od nieruchomości',
      source: 'ePłatności, Urząd m.st. Warszawy',
      rows: [['Rata', 'IV, 2026'], ['Kwota', '210,00 zł'], ['Termin', '16.11.2026'], ['Płatność', 'Apple Pay']],
      label: 'Zapłać 210 zł',
      then: () => this.chat.result({ title: 'Zapłacono', source: 'ePłatności', rows: [['Kwota', '210,00 zł'], ['Potwierdzenie', 'EP/2026/7 214 088'], ['Prowizja', 'brak']] }),
    });
  }

  async sms(): Promise<void> {
    await this.chat.say('Wklej treść albo zrzut ekranu wiadomości.');
    this.chat.chips([{ label: 'Wklej z SMS-a', say: '„Poczta: paczka zatrzymana z powodu braku opłaty 1,20 zł. Opłać: poczta-dostawa24.top/pl”', go: () => this.smsCheck() }]);
    this.chat.pending = () => this.smsCheck();
  }

  async smsCheck(): Promise<void> {
    await this.chat.info({
      icon: 'alert',
      tone: 'warn',
      title: 'To oszustwo (phishing)',
      source: 'Lista Ostrzeżeń CERT Polska',
      rows: [['Domena', 'poczta-dostawa24.top'], ['Zarejestrowana', '3 dni temu'], ['Na Liście Ostrzeżeń', 'tak, od wczoraj'], ['Wzorzec', 'fałszywa dopłata do przesyłki']],
    });
    await this.chat.say('Nie otwieraj linku. Czy podałaś na tej stronie dane karty albo logowania do banku?');
    this.chat.chips([
      { label: 'Nie, tylko przeczytałam', go: () => this.cert() },
      {
        label: 'Tak, podałam dane karty',
        go: async () => {
          await this.cards();
          await this.cert();
        },
      },
    ]);
  }

  async cert(): Promise<void> {
    await this.chat.confirmCard({
      icon: 'shield',
      title: 'Zgłoszenie do CERT Polska',
      source: 'Bezpiecznie w sieci',
      rows: [['Kategoria', 'Złośliwa strona internetowa'], ['Adres', 'poczta-dostawa24.top'], ['Skąd', 'link z SMS-a']],
      label: 'Wyślij zgłoszenie',
      then: async () => {
        await this.chat.result({ title: 'Zgłoszenie wysłane', source: 'Bezpiecznie w sieci', rows: [['Status', 'przekazane do CERT Polska'], ['SMS', 'prześlij go jeszcze na bezpłatny numer 8080']] });
        await this.chat.say('Zgłosiłem stronę do CERT Polska. Prześlij jeszcze tego SMS-a na bezpłatny numer <b>8080</b>, wtedy operatorzy szybciej zablokują nadawcę.');
      },
    });
  }

  async punkty(): Promise<void> {
    await this.chat.info({
      icon: 'clock',
      title: 'Punkty karne: 5',
      source: 'CEPiK',
      rows: [['Wykroczenie', 'prędkość +21–25 km/h, 12.05.2026'], ['Wygasają', '12.05.2027'], ['Limit', '24 pkt']],
      note: 'Punkty wygasają po roku od opłacenia mandatu.',
    });
  }

  async docShow(id: DocumentId | string): Promise<void> {
    const doc = this.persona.doc(id);
    await this.chat.card({ type: 'doc', docId: doc.id, confirm: () => this.znak.scan({ doc: id }) });
  }

  async dowodWaz(): Promise<void> {
    await this.chat.say('Twój dowód jest ważny do <b>20.05.2031</b>. To e-dowód z warstwą elektroniczną. Na nowy wniosek masz jeszcze czas, przypomnę Ci o nim wcześniej.');
    this.chat.chips([
      { label: 'Przypomnij w marcu 2031', go: () => this.chat.result({ title: 'Przypomnienie ustawione', rows: [['Kiedy', '20.03.2031, 9:00']] }) },
      { label: 'Nie trzeba' },
    ]);
  }

  async kdr(): Promise<void> {
    await this.chat.say('Z Kartą Dużej Rodziny masz ulgę 37% na pociągi (49% na bilet miesięczny), bezpłatny wstęp do parków narodowych i zniżki u partnerów. Pokazać partnerów w Twojej okolicy?');
    this.chat.chips([
      {
        label: 'Pokaż w okolicy',
        go: () =>
          this.chat.info({
            icon: 'doc',
            title: 'Partnerzy KDR w pobliżu',
            source: 'Wyszukiwarka partnerów KDR (empatia.gov.pl)',
            rows: [['Muzeum w okolicy', 'zniżka na bilet rodzinny'], ['Basen miejski', 'zniżka na wejście'], ['Orlen', '8 gr/l, paliwa premium 10 gr/l']],
          }),
      },
    ]);
  }

  async bloodWhen(): Promise<void> {
    if (!this.donor.hasProfile || !this.donor.profile) {
      return this.becomeDonor();
    }
    const profile = this.donor.profile;
    const center = this.donor.favoriteCenter();
    const stock = STOCK_META[center.stocks[profile.bloodGroup]].label.toLowerCase();
    const rows: Row[] = [
      ['Grupa krwi', profile.bloodGroup],
      [`Stan w ${center.shortName}`, stock],
      ...this.donor.eligibility().map(
        (e): Row => [
          e.label,
          e.eligible ? 'możesz oddać już dziś' : `za ${e.daysRemaining} dni (${formatIsoDatePl(e.earliestDate)})`,
        ],
      ),
    ];
    await this.chat.info({
      icon: 'drop',
      title: 'Terminy donacji i stany krwi',
      source: 'Ogólnopolski rejestr RCKiK',
      rows,
    });
    const whole = this.donor.eligibility().find((e) => e.component === 'krew_pelna');
    if (whole && !whole.eligible) {
      await this.chat.say(
        `Po ostatniej donacji w Wodzisławiu Śląskim na krew pełną poczekasz do <b>${formatIsoDatePl(whole.earliestDate)}</b>, ale <b>osocze i płytki krwi</b> możesz oddać już teraz. W ${center.shortName} stan grupy <b>${profile.bloodGroup}</b> jest <b>${stock}</b>.`,
      );
    } else {
      await this.chat.say(`Możesz oddać krew pełną, osocze lub płytki już dziś. W ${center.shortName} stan grupy <b>${profile.bloodGroup}</b> jest <b>${stock}</b>.`);
    }
    this.chat.chips([
      { label: 'Umów donację', go: () => this.bloodBook() },
      { label: 'Zaświadczenie do PIT', go: () => this.bloodCert() },
    ]);
  }

  async bloodBook(): Promise<void> {
    if (!this.donor.hasProfile) {
      return this.becomeDonor();
    }
    const fav = this.donor.favoriteCenter();
    const alt = RCKIK_CENTERS.find((c) => c.id === 'wodzislaw') ?? RCKIK_CENTERS[1];
    const eligibleComp = this.donor.eligibility().find((e) => e.eligible) ?? this.donor.eligibility()[0];
    await this.chat.say('W którym centrum RCKiK chcesz oddać krew lub osocze? Dane między wszystkimi centrami synchronizują się automatycznie.');
    const chooseSlot = async (centerId: string, centerName: string) => {
      await this.chat.confirmCard({
        icon: 'calendar',
        title: 'Rezerwacja wizyty w RCKiK',
        source: 'Ogólnopolski system rejestracji dawców',
        rows: [
          ['Placówka', centerName],
          ['Składnik', eligibleComp.label],
          ['Termin', '02.12.2026, 09:30'],
          ['Dokument', 'mDawca Krwi / mDowód'],
        ],
        note: 'Na miejscu wypełnisz końcową ankietę kwalifikacyjną i przejdziesz badanie hemoglobiny.',
        label: 'Potwierdź wizytę',
        then: async () => {
          this.donor.bookAppointment({
            centerId,
            component: eligibleComp.component,
            date: '2026-12-02',
            time: '09:30',
          });
          await this.chat.result({
            title: 'Wizyta potwierdzona',
            source: centerName,
            rows: [
              ['Składnik', eligibleComp.label],
              ['Termin', '02.12.2026, 09:30'],
              ['Przypomnienie', 'dodane na ekran główny'],
            ],
          });
        },
      });
    };
    this.chat.chips([
      { label: fav.shortName, go: () => chooseSlot(fav.id, fav.name) },
      ...(alt.id !== fav.id ? [{ label: alt.shortName, go: () => chooseSlot(alt.id, alt.name) }] : []),
      {
        label: 'Wybierz termin w kalendarzu',
        go: async () => {
          await this.chat.say('Otwieram ekran rezerwacji w dokumencie mDawca Krwi.');
          this.ui.openDetail('hdk', 'book');
        },
      },
    ]);
  }

  async bloodCert(): Promise<void> {
    if (!this.donor.hasProfile) {
      return this.becomeDonor();
    }
    const sum = this.donor.yearSummary(2026);
    const rows: Row[] = [
      ['Okres', 'Rok 2026 (wszystkie RCKiK)'],
      ...sum.byCenter.map((c): Row => [c.centerName, `${formatLitersPl(c.liters)} L (${c.count} don.)`]),
      ['Łącznie oddano', `${formatLitersPl(sum.totalLiters)} L`],
      ['Ulga w PIT (130 zł/L)', `${sum.pitDeductionPln.toFixed(2).replace('.', ',')} zł`],
    ];
    await this.chat.info({
      icon: 'doc',
      title: 'Zbiorcze zaświadczenie do PIT',
      source: 'Ogólnopolski rejestr dawców krwi',
      rows,
      note: 'Dane z wszystkich centrów RCKiK są zsumowane automatycznie — nie musisz składać wniosku o przeniesienie akt.',
    });
    this.chat.chips([{ label: 'Umów donację', go: () => this.bloodBook() }]);
  }

  async bloodZhdk(): Promise<void> {
    if (!this.donor.hasProfile || !this.donor.profile) {
      return this.becomeDonor();
    }
    const bp = this.donor.badgeProgress();
    const medsPreview = ZK_MEDICINES.slice(0, 3)
      .map((m) => m.name)
      .join(', ');
    await this.chat.info({
      icon: 'award',
      title: 'Odznaki ZHDK i leki (ZK)',
      source: 'RCKiK, wykaz MZ dla ZHDK',
      rows: [
        ['Oddano łącznie', `${formatLitersPl(this.donor.totalLiters())} L`],
        ['Status ZHDK', this.donor.zhdkIssued() ? `Wydana (${bp?.highestUnlocked?.shortName})` : bp?.nextBadge ? `Do ${bp.nextBadge.shortName}: ${formatLitersPl(bp.nextTargetLiters)} L` : 'Aktywna'],
        ['Przykładowe leki ZK', medsPreview],
      ],
      note: 'Receptę z kodem uprawnienia ZK wystawia lekarz. Aktualną listę leków znajdziesz w mojeIKP.',
    });
    this.chat.chips([{ label: 'Kiedy mogę oddać krew?', go: () => this.bloodWhen() }]);
  }

  private async becomeDonor(): Promise<void> {
    await this.chat.info({
      icon: 'drop',
      title: 'Jak zostać honorowym dawcą krwi?',
      source: 'RCKiK, twojakrew.pl',
      rows: [
        ['Wiek i waga', '18–65 lat, min. 50 kg'],
        ['Dokument', 'Wystarczy mDowód w aplikacji'],
        ['Dni wolne', '2 dni zwolnienia z pracy lub uczelni'],
      ],
      note: 'Po pierwszej donacji dokument mDawca Krwi oraz wyniki badań pojawią się automatycznie w portfelu mObywatela.',
    });
    this.chat.chips([{ label: 'Co mam do załatwienia?', go: () => this.todo() }]);
  }

  async fallback(): Promise<void> {
    await this.chat.say('Tego w tej wersji jeszcze nie załatwię. Najbliżej pasuje:');
    this.chat.chips([
      ...(this.donor.hasProfile ? [{ label: 'Kiedy mogę oddać krew?', go: () => this.bloodWhen() }] : []),
      { label: 'Co mam do załatwienia?', go: () => this.todo() },
      { label: 'Zgubiłam portfel', go: () => this.portfel() },
      { label: 'Kupuję używane auto', go: () => this.auto() },
    ]);
  }
}
