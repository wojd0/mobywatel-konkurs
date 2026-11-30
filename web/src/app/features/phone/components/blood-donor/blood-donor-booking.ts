import { Component, WritableSignal, computed, inject, linkedSignal, signal } from '@angular/core';
import { ChatStore } from '../../chat/chat-store';
import { BLOOD_DEMO_TODAY } from '../../data/blood-donor.data';
import {
  BloodDonorStore,
  computeBookingWindow,
  computeSlotsForDay,
  formatIsoDatePl,
} from '../../state/blood-donor-store';
import { PhoneUi } from '../../state/phone-ui';

@Component({
  selector: 'app-blood-donor-booking',
  templateUrl: './blood-donor-booking.html',
})
export class BloodDonorBooking {
  protected readonly donor = inject(BloodDonorStore);
  private readonly ui = inject(PhoneUi);
  private readonly chat = inject(ChatStore);

  protected readonly orderedCenters = computed(() => {
    const favoriteId = this.donor.favoriteCenterId();
    const favorite = this.donor.allCenters.find((c) => c.id === favoriteId);
    const others = this.donor.allCenters.filter((c) => c.id !== favoriteId);
    return favorite ? [favorite, ...others] : [...this.donor.allCenters];
  });

  protected readonly centerQuery = signal('');

  protected readonly filteredCenters = computed(() => {
    const query = this.centerQuery().trim().toLowerCase();
    if (!query) {
      return this.orderedCenters();
    }
    return this.orderedCenters().filter((c) =>
      [c.name, c.shortName, c.city, c.address].some((field) => field.toLowerCase().includes(query)),
    );
  });

  protected readonly centerId = linkedSignal(() => this.donor.favoriteCenterId());

  protected readonly checkHealth = signal(false);
  protected readonly checkWeight = signal(false);
  protected readonly checkProcedures = signal(false);
  protected readonly checkMedications = signal(false);
  protected readonly submitting = signal(false);

  protected readonly selectedCenter = computed(
    () => this.donor.allCenters.find((c) => c.id === this.centerId()) ?? this.donor.favoriteCenter(),
  );

  private readonly wholeBloodEarliest = computed(
    () => this.donor.eligibility().find((e) => e.component === 'krew_pelna')?.earliestDate ?? BLOOD_DEMO_TODAY,
  );

  private readonly bookingWindow = computed(() =>
    computeBookingWindow(this.selectedCenter(), this.wholeBloodEarliest()),
  );

  protected readonly minDate = computed(() => this.bookingWindow().minDate);
  protected readonly maxDate = computed(() => this.bookingWindow().maxDate);

  protected readonly selectedDate = linkedSignal<
    { minDate: string; maxDate: string },
    string
  >({
    source: this.bookingWindow,
    computation: (range, prev) => {
      const current = prev?.value ?? '';
      return current && current >= range.minDate && current <= range.maxDate ? current : range.minDate;
    },
  });

  protected readonly availableTimes = computed(() => computeSlotsForDay(this.selectedCenter(), this.selectedDate()));

  protected readonly selectedTime = linkedSignal<readonly string[], string>({
    source: this.availableTimes,
    computation: (slots, prev) => {
      const current = prev?.value ?? '';
      return current && slots.includes(current) ? current : (slots[0] ?? '');
    },
  });

  protected readonly canSubmit = computed(() => {
    const date = this.selectedDate();
    const time = this.selectedTime();
    return (
      !this.submitting() &&
      this.checkHealth() &&
      this.checkWeight() &&
      this.checkProcedures() &&
      this.checkMedications() &&
      !!date &&
      date >= this.minDate() &&
      date <= this.maxDate() &&
      !!time &&
      this.availableTimes().includes(time)
    );
  });

  protected formatDate(iso: string): string {
    return formatIsoDatePl(iso);
  }

  protected setCheck(target: WritableSignal<boolean>, event: Event): void {
    target.set((event.target as HTMLInputElement).checked);
  }

  protected openDatePicker(event: Event): void {
    const input = event.target as HTMLInputElement & { showPicker?: () => void };
    try {
      input.showPicker?.();
    } catch {
      // Ignoruj ograniczenia przeglądarki przy programowym otwarciu kalendarza.
    }
  }

  protected onDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) {
      this.selectedDate.set(value);
    }
  }

  protected onTimeChange(event: Event): void {
    this.selectedTime.set((event.target as HTMLSelectElement).value);
  }

  protected async confirmBooking(): Promise<void> {
    if (!this.canSubmit()) {
      return;
    }
    this.submitting.set(true);
    try {
      await this.chat.faceId();
      this.donor.bookAppointment({
        centerId: this.centerId(),
        component: 'krew_pelna',
        date: this.selectedDate(),
        time: this.selectedTime(),
      });
      this.ui.hdkView.set('main');
    } finally {
      this.submitting.set(false);
    }
  }
}
