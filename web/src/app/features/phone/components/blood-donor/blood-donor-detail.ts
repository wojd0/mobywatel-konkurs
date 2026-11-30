import { Component, ViewEncapsulation, inject, input, signal } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { BookedAppointment } from '../../models/blood-donor.model';
import { WalletDocument } from '../../models/person.model';
import { BloodDonorStore, formatIsoDatePl } from '../../state/blood-donor-store';
import { Persona } from '../../state/persona';
import { PhoneUi } from '../../state/phone-ui';
import { ZnakTransfer } from '../../znak/znak-transfer';
import { DocFace } from '../doc-face/doc-face';
import { BloodDonorBooking } from './blood-donor-booking';
import { BloodDonorVisits } from './blood-donor-visits';

@Component({
  selector: 'app-blood-donor-detail',
  imports: [DocFace, Icon, BloodDonorVisits, BloodDonorBooking],
  templateUrl: './blood-donor-detail.html',
  styleUrl: './blood-donor-detail.css',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'bd-root', '(document:keydown.escape)': 'cancelTarget.set(null)' },
})
export class BloodDonorDetail {
  protected readonly ui = inject(PhoneUi);
  protected readonly donor = inject(BloodDonorStore);
  private readonly persona = inject(Persona);
  private readonly assistant = inject(Assistant);
  private readonly znak = inject(ZnakTransfer);

  readonly doc = input.required<WalletDocument>();

  protected readonly view = this.ui.hdkView;
  protected readonly person = this.persona.person;
  protected readonly cancelTarget = signal<BookedAppointment | null>(null);

  protected formatDate(iso: string): string {
    return formatIsoDatePl(iso);
  }

  protected confirmCancel(booking: BookedAppointment): void {
    this.donor.cancelAppointment(booking.id);
    this.cancelTarget.set(null);
  }

  protected confirmData(): void {
    void this.znak.scan({ doc: 'hdk' });
  }

  protected openAssistant(): void {
    this.ui.detailOpen.set(false);
    this.assistant.startTopic(this.person.ask.hdk || 'Kiedy mogę znowu oddać krew?');
  }
}
