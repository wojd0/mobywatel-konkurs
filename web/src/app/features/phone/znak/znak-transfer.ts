import { DOCUMENT, DestroyRef, Service, WritableSignal, computed, inject, signal } from '@angular/core';
import { vibrate } from '../../../core/browser/storage';
import { hourMinute } from '../../../core/time/format';
import { silhouetteSvg } from '../../../shared/sylwetki/sylwetki';
import { ZnakApi } from '../../../shared/znak/znak-api';
import { randomToken, znakSvg } from '../../../shared/znak/znak-codec';
import { ReceivedTransfer, ZnakOwner, ZnakRow } from '../../../shared/znak/znak.model';
import { ChatStore } from '../chat/chat-store';
import { SCOPES, isScopeKey } from '../data/scopes';
import { Row } from '../models/person.model';
import { FlowResult, ScopeKey } from '../models/znak.model';
import { Persona } from '../state/persona';

export interface ScanOptions {
  doc?: string;
  kto?: string;
}

export interface ReceiveOptions {
  cel?: string;
}

export type ScannerScreen =
  | { kind: 'scan' }
  | { kind: 'consent'; owner: ZnakOwner & { dev: string }; rows: readonly Row[]; scopeName: string | null }
  | { kind: 'done'; recipient: string; time: string; labels: readonly string[]; result: FlowResult };

export interface ReceivedScreen {
  kind: 'received';
  title: string;
  time: string;
  photo: string | null;
  name: string;
  vehicle: string | null;
  rows: readonly ZnakRow[];
  secondsLeft: WritableSignal<number>;
  finishLabel: string;
  result: FlowResult;
}

export type ReceiveScreen = { kind: 'show' } | ReceivedScreen;

export type OwnerLookup = 'ok' | 'stale' | 'offline';

const DEFAULT_WAIT = 'Czekam na dane…';

interface Flow {
  resolve: (result: FlowResult) => void;
  options?: ScanOptions | ReceiveOptions;
  timer?: ReturnType<typeof setInterval>;
}

@Service({ autoProvided: false })
export class ZnakTransfer {
  private readonly api = inject(ZnakApi);
  private readonly chat = inject(ChatStore);
  private readonly persona = inject(Persona);
  private readonly document = inject(DOCUMENT);
  private scanFlow: Flow | null = null;
  private receiveFlow: Flow | null = null;
  private waitLocked = false;

  readonly device = this.resolveDevice();
  readonly token = signal(randomToken());
  readonly svg = computed(() => znakSvg(this.token()));
  readonly scope = signal<ScopeKey>('tozsamosc');
  readonly scannerOpen = signal(false);
  readonly scannerScreen = signal<ScannerScreen | null>(null);
  readonly receiveOpen = signal(false);
  readonly receiveScreen = signal<ReceiveScreen | null>(null);
  readonly waitText = signal(DEFAULT_WAIT);
  readonly active = computed(() => this.scannerOpen() || this.receiveOpen());

  constructor() {
    const renew = setInterval(() => this.renewToken(), 30000);
    const beat = setInterval(() => void this.beat(), 1200);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(renew);
      clearInterval(beat);
      clearInterval(this.receiveFlow?.timer);
    });
  }

  renewToken(): void {
    this.token.set(randomToken());
  }

  isOwnToken(token: number): boolean {
    return token === this.token();
  }

  scan(options: ScanOptions = {}): Promise<FlowResult> {
    if (this.scanFlow) {
      this.finishScan({ ok: false });
    }
    return new Promise((resolve) => {
      this.scanFlow = { resolve, options };
      this.scannerScreen.set({ kind: 'scan' });
      this.scannerOpen.set(true);
    });
  }

  showOwnZnak(): void {
    const opts = this.scanFlow?.options as ScanOptions | undefined;
    const cel = opts?.doc === 'hdk' ? 'krwiodawca' : undefined;
    this.finishScan({ ok: false });
    setTimeout(() => void this.receive(cel ? { cel } : {}), 330);
  }

  async lookup(token: number): Promise<OwnerLookup> {
    const flow = this.scanFlow;
    let owner: ZnakOwner;
    try {
      owner = await this.api.owner(token, this.device);
    } catch {
      return 'offline';
    }
    if (!owner?.dev) {
      return 'stale';
    }
    if (flow !== this.scanFlow) {
      return 'ok';
    }
    vibrate(this.document.defaultView?.navigator, 60);
    const fields = owner.zakres ?? SCOPES.tozsamosc.pola;
    const data: Record<string, string> = { foto: 'foto', ...this.persona.person.moje };
    const rows: Row[] = fields.map(([label, key]) => [label, data[key] || key]);
    const scopeName = owner.cel && isScopeKey(owner.cel) ? SCOPES[owner.cel].nazwa : null;
    this.scannerScreen.set({ kind: 'consent', owner: { ...owner, dev: owner.dev }, rows, scopeName });
    return 'ok';
  }

  decline(owner: ZnakOwner & { dev: string }): void {
    this.api.transfer({ to: owner.dev, from: this.device, ok: false }).catch(() => undefined);
    this.finishScan({ ok: false });
  }

  async share(owner: ZnakOwner & { dev: string }, rows: readonly Row[]): Promise<void> {
    const flow = this.scanFlow;
    await this.chat.faceId();
    if (flow !== this.scanFlow) {
      return;
    }
    const person = this.persona.person;
    try {
      await this.api.transfer({
        to: owner.dev,
        from: this.device,
        ok: true,
        dane: {
          od: person.imie + ' ' + person.nazwisko,
          foto: person.id,
          cel: owner.cel,
          rows,
          pojazd: owner.cel === 'mstluczka' ? { model: person.moje.pojazd_model, kolor: person.moje.pojazd_kolor } : null,
        },
      });
    } catch {}
    const time = hourMinute();
    const recipient = owner.kto ?? '';
    const labels = rows.map(([label]) => label);
    this.scannerScreen.set({
      kind: 'done',
      recipient,
      time,
      labels,
      result: { ok: true, wynik: { przekazano: true, odbiorca: owner.kto, zakres: labels, godzina: time } },
    });
  }

  finishScan(result: FlowResult): void {
    const flow = this.scanFlow;
    if (!flow) {
      return;
    }
    this.scanFlow = null;
    this.scannerOpen.set(false);
    setTimeout(() => {
      if (!this.scanFlow) {
        this.scannerScreen.set(null);
      }
    }, 320);
    flow.resolve(result);
  }

  receive(options: ReceiveOptions = {}): Promise<FlowResult> {
    if (this.receiveFlow) {
      this.finishReceive({ ok: false });
    }
    this.scope.set(options.cel && isScopeKey(options.cel) ? options.cel : 'tozsamosc');
    return new Promise((resolve) => {
      this.receiveFlow = { resolve, options };
      this.waitText.set(DEFAULT_WAIT);
      this.waitLocked = false;
      this.receiveScreen.set({ kind: 'show' });
      this.receiveOpen.set(true);
      void this.beat();
    });
  }

  selectScope(scope: ScopeKey): void {
    this.scope.set(scope);
    this.renewToken();
    void this.beat();
  }

  finishReceive(result: FlowResult): void {
    const flow = this.receiveFlow;
    this.receiveFlow = null;
    this.scope.set('tozsamosc');
    this.receiveOpen.set(false);
    setTimeout(() => {
      if (!this.receiveFlow) {
        this.receiveScreen.set(null);
      }
    }, 320);
    clearInterval(flow?.timer);
    flow?.resolve(result);
  }

  private async beat(): Promise<void> {
    if (this.document.visibilityState !== 'visible') {
      return;
    }
    const scope = SCOPES[this.scope()];
    try {
      const response = await this.api.beat({
        dev: this.device,
        token: this.token(),
        kind: 'telefon',
        kto: 'Telefon z mObywatelem',
        cel: this.scope(),
        zakres: scope.pola,
      });
      if (response.zmien) {
        this.renewToken();
      }
      if (this.receiveFlow && this.receiveScreen()?.kind === 'show' && !this.waitLocked) {
        this.waitText.set(response.skanuje ? 'Druga osoba potwierdza przekazanie…' : DEFAULT_WAIT);
      }
      (response.otrzymane ?? []).forEach((transfer) => this.received(transfer));
    } catch {}
  }

  private received(transfer: ReceivedTransfer): void {
    if (!transfer.ok) {
      if (this.receiveFlow && this.receiveScreen()?.kind === 'show') {
        this.waitLocked = true;
        this.waitText.set('Druga osoba odmówiła. Możesz poprosić jeszcze raz.');
        setTimeout(() => (this.waitLocked = false), 6000);
      }
      return;
    }
    if (!this.receiveFlow) {
      this.receiveFlow = { resolve: () => undefined };
    }
    const flow = this.receiveFlow;
    const data = transfer.dane;
    const rows = data?.rows ?? [];
    const hasPhoto = rows.some((row) => row[1] === 'foto');
    const rest = rows.filter((row) => row[1] !== 'foto');
    const name = rows.find((row) => row[0] === 'Imię i nazwisko' || row[0] === 'Kierowca')?.[1];
    const goal = data?.cel;
    const scope = goal && isScopeKey(goal) ? SCOPES[goal] : SCOPES.tozsamosc;
    vibrate(this.document.defaultView?.navigator, [80, 40, 80]);
    const result: FlowResult = {
      ok: true,
      wynik: { imie_nazwisko: name || 'osoba pełnoletnia', zakres: scope.nazwa, dane: Object.fromEntries(rest), status: 'przekazane z mObywatela' },
    };
    const photo = hasPhoto ? (/^[a-z]+$/.test(data?.foto ?? '') ? data?.foto ?? 'marta' : 'marta') : null;
    const vehicle = data?.pojazd?.model ? silhouetteSvg(String(data.pojazd.model), String(data.pojazd.kolor || '')) : null;
    const secondsLeft = signal(180);
    this.receiveScreen.set({
      kind: 'received',
      title: scope.nazwa,
      time: hourMinute(),
      photo,
      name: name || 'Osoba pełnoletnia',
      vehicle,
      rows: rest.filter((row) => row[1] !== name),
      secondsLeft,
      finishLabel: goal === 'mstluczka' ? 'Dalej' : 'Zakończ',
      result,
    });
    this.receiveOpen.set(true);
    clearInterval(flow.timer);
    flow.timer = setInterval(() => {
      secondsLeft.update((value) => Math.max(0, value - 1));
      if (!secondsLeft()) {
        this.finishReceive(result);
      }
    }, 1000);
  }

  private resolveDevice(): string {
    const random = () => Math.random().toString(36).slice(2, 10);
    try {
      const storage = this.document.defaultView?.sessionStorage;
      let device = storage?.getItem('mobDev');
      if (!device) {
        device = random();
        storage?.setItem('mobDev', device);
      }
      return device;
    } catch {
      return random();
    }
  }
}
