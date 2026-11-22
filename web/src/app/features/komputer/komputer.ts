import { Component, DOCUMENT, DestroyRef, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { TrustedHtml } from '../../shared/html/trusted-html';
import { silhouetteSvg } from '../../shared/sylwetki/sylwetki';
import { ZnakApi } from '../../shared/znak/znak-api';
import { randomToken, znakSvg } from '../../shared/znak/znak-codec';
import { TransferPayload, ZnakRow } from '../../shared/znak/znak.model';

type KomputerState = '' | 'tel' | 'no';

const WAITING = 'Czekam na zeskanowanie znaku telefonem…';
const RECIPIENT = 'Autoplus Wypożyczalnia Samochodów';
const SCOPE: readonly ZnakRow[] = [
  ['Zdjęcie', 'foto'],
  ['Imię i nazwisko', 'imie_nazwisko'],
  ['Data urodzenia', 'data_urodzenia'],
  ['PESEL', 'pesel'],
  ['Numer dowodu', 'nr_dowodu'],
  ['Prawo jazdy', 'prawo_jazdy'],
];

@Component({
  selector: 'app-komputer',
  imports: [TrustedHtml],
  templateUrl: './komputer.html',
  styleUrl: './komputer.css',
  encapsulation: ViewEncapsulation.None,
})
export class Komputer {
  private readonly api = inject(ZnakApi);
  private readonly document = inject(DOCUMENT);
  private readonly device = 'web' + Math.random().toString(36).slice(2, 10);
  private done = false;
  private stateTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly token = signal(randomToken());
  protected readonly ring = computed(() => znakSvg(this.token()));
  protected readonly car = this.carSvg();
  protected readonly state = signal<KomputerState>('');
  protected readonly stateText = signal(WAITING);
  protected readonly result = signal<TransferPayload | null>(null);
  protected readonly time = signal('');
  protected readonly rows = computed(() => (this.result()?.rows ?? []).filter((row) => row[1] !== 'foto'));
  protected readonly hasPhoto = computed(() => (this.result()?.rows ?? []).some((row) => row[1] === 'foto'));
  protected readonly photo = computed(() => {
    const foto = this.result()?.foto ?? '';
    return 'url(assets/foto-' + (/^[a-z]+$/.test(foto) ? foto : 'marta') + '.jpg)';
  });

  constructor() {
    const meta = inject(Meta);
    meta.updateTag({ name: 'theme-color', content: '#ffffff' });
    const renew = setInterval(() => {
      if (!this.done) {
        this.renew();
      }
    }, 30000);
    const beat = setInterval(() => void this.beat(), 1000);
    void this.beat();
    inject(DestroyRef).onDestroy(() => {
      clearInterval(renew);
      clearInterval(beat);
      if (this.stateTimer) {
        clearTimeout(this.stateTimer);
      }
    });
  }

  protected reset(): void {
    this.done = false;
    this.renew();
    this.result.set(null);
    this.setState('', WAITING);
    void this.beat();
  }

  private renew(): void {
    this.token.set(randomToken());
  }

  private setState(state: KomputerState, text: string): void {
    this.state.set(state);
    this.stateText.set(text);
  }

  private async beat(): Promise<void> {
    if (this.done) {
      return;
    }
    try {
      const response = await this.api.beat({ dev: this.device, token: this.token(), kind: 'web', kto: RECIPIENT, cel: 'tozsamosc', zakres: SCOPE });
      if (response.zmien) {
        this.renew();
      }
      for (const transfer of response.otrzymane ?? []) {
        if (transfer.ok && transfer.dane) {
          this.show(transfer.dane);
          return;
        }
        this.setState('no', 'Przekazanie danych zostało odrzucone na telefonie. Możesz spróbować ponownie.');
        this.stateTimer = setTimeout(() => {
          if (this.state() === 'no') {
            this.setState('', WAITING);
          }
        }, 6000);
        return;
      }
      if (response.skanuje) {
        this.setState('tel', 'Znak zeskanowany. Potwierdź przekazanie danych na telefonie.');
      } else if (this.state() !== 'no') {
        this.setState('', WAITING);
      }
    } catch {}
  }

  private show(data: TransferPayload): void {
    this.done = true;
    this.time.set('godz. ' + new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }));
    this.result.set(data);
  }

  private carSvg(): string {
    try {
      return silhouetteSvg('Toyota Yaris', 'biały');
    } catch {
      return '';
    }
  }
}
