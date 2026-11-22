import { Component, DOCUMENT, ElementRef, afterRenderEffect, computed, inject, signal, untracked, viewChild } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { decodeZnak } from '../../../../shared/znak/znak-codec';
import { ZnakTransfer } from '../../znak/znak-transfer';

@Component({
  selector: 'div[app-znak-scanner]',
  imports: [Icon],
  templateUrl: './znak-scanner.html',
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    '[class]': 'hostClass()',
  },
})
export class ZnakScanner {
  protected readonly znak = inject(ZnakTransfer);
  private readonly document = inject(DOCUMENT);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  protected readonly screen = this.znak.scannerScreen;
  protected readonly hint = signal('Uruchamiam aparat…');
  protected readonly live = signal(false);
  protected readonly seen = signal(false);
  protected readonly hostClass = computed(() => {
    const screen = this.screen();
    const tone = screen ? (screen.kind === 'scan' ? ' dark scan' : ' light') : '';
    return 'qrx' + (this.znak.scannerOpen() ? ' on' : '') + tone;
  });
  protected readonly consent = computed(() => {
    const screen = this.screen();
    return screen?.kind === 'consent' ? screen : null;
  });
  protected readonly done = computed(() => {
    const screen = this.screen();
    return screen?.kind === 'done' ? screen : null;
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const screen = this.screen();
      const video = this.video()?.nativeElement;
      if (screen?.kind !== 'scan' || !video) {
        return;
      }
      const session = { active: true, stream: null as MediaStream | null };
      onCleanup(() => {
        session.active = false;
        session.stream?.getTracks().forEach((track) => track.stop());
      });
      untracked(() => void this.runCamera(video, session));
    });
  }

  protected close(): void {
    this.znak.finishScan({ ok: false });
  }

  protected showOwn(): void {
    this.znak.showOwnZnak();
  }

  private async runCamera(video: HTMLVideoElement, session: { active: boolean; stream: MediaStream | null }): Promise<void> {
    this.hint.set('Uruchamiam aparat…');
    this.live.set(false);
    this.seen.set(false);
    let stream: MediaStream;
    try {
      stream = await this.document.defaultView!.navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
    } catch {
      this.hint.set('Brak dostępu do aparatu. Zezwól na aparat w ustawieniach przeglądarki.');
      return;
    }
    if (!session.active) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    session.stream = stream;
    video.srcObject = stream;
    try {
      await video.play();
    } catch {}
    this.live.set(true);
    this.hint.set('Szukam znaku…');
    const canvas = this.document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    let last: number | null = null;
    let lastTime = 0;
    let busy = false;
    const loop = async () => {
      if (!session.active || !context) {
        return;
      }
      if (video.readyState >= 2 && !busy) {
        const width = 480;
        const height = Math.round((width * video.videoHeight) / video.videoWidth) || 360;
        canvas.width = width;
        canvas.height = height;
        context.drawImage(video, 0, 0, width, height);
        let found = decodeZnak(context.getImageData(0, 0, width, height).data, width, height);
        this.seen.set(!!found);
        if (found && this.znak.isOwnToken(found.token)) {
          this.hint.set('To Twój własny znak. Zeskanuj znak odbiorcy.');
          found = null;
        }
        if (found) {
          if (last === found.token && Date.now() - lastTime < 1500) {
            busy = true;
            this.hint.set('Rozpoznano znak, sprawdzam…');
            const result = await this.znak.lookup(found.token);
            if (result === 'ok') {
              return;
            }
            this.hint.set(result === 'stale' ? 'Ten znak jest nieaktualny. Poproś o odświeżenie ekranu.' : 'Brak połączenia. Spróbuj jeszcze raz.');
            busy = false;
          }
          last = found.token;
          lastTime = Date.now();
        }
      }
      setTimeout(() => void loop(), 90);
    };
    void loop();
  }
}
