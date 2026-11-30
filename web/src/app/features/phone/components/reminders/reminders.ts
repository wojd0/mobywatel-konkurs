import { Component, computed, inject } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { BloodDonorStore } from '../../state/blood-donor-store';
import { Persona } from '../../state/persona';

@Component({
  selector: 'section[app-reminders]',
  imports: [Icon],
  templateUrl: './reminders.html',
})
export class Reminders {
  private readonly assistant = inject(Assistant);
  private readonly donor = inject(BloodDonorStore);
  private readonly baseTiles = inject(Persona).person.tiles;

  protected readonly tiles = computed(() => [
    ...this.donor.bookedAppointmentTiles(),
    ...this.baseTiles,
  ]);

  protected open(): void {
    this.assistant.openTodo();
  }
}
