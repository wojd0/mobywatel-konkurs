import { Component, computed, inject } from '@angular/core';
import { PhoneUi } from '../../state/phone-ui';

@Component({
  selector: 'div[app-face-id]',
  templateUrl: './face-id.html',
  host: {
    '[class.on]': 'state() !== "off"',
    '[class.done]': 'state() === "done"',
    '[attr.aria-hidden]': 'state() === "off"',
  },
})
export class FaceId {
  private readonly ui = inject(PhoneUi);

  protected readonly state = computed(() => this.ui.faceId());
}
