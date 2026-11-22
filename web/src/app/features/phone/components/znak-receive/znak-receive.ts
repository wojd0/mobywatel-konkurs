import { Component, computed, inject } from '@angular/core';
import { minutesSeconds } from '../../../../core/time/format';
import { TrustedHtml } from '../../../../shared/html/trusted-html';
import { Icon } from '../../../../shared/icon/icon';
import { SCOPES, SELECTABLE_SCOPES } from '../../data/scopes';
import { ZnakTransfer } from '../../znak/znak-transfer';

@Component({
  selector: 'div[app-znak-receive]',
  imports: [Icon, TrustedHtml],
  templateUrl: './znak-receive.html',
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    '[class]': 'hostClass()',
  },
})
export class ZnakReceive {
  protected readonly znak = inject(ZnakTransfer);

  protected readonly scopes = SCOPES;
  protected readonly selectable = SELECTABLE_SCOPES;
  protected readonly screen = this.znak.receiveScreen;
  protected readonly received = computed(() => {
    const screen = this.screen();
    return screen?.kind === 'received' ? screen : null;
  });
  protected readonly hostClass = computed(() => 'qrx' + (this.znak.receiveOpen() ? ' on' : '') + (this.screen() ? ' light' : ''));

  protected countdown(seconds: number): string {
    return minutesSeconds(seconds);
  }

  protected close(): void {
    this.znak.finishReceive({ ok: false });
  }
}
