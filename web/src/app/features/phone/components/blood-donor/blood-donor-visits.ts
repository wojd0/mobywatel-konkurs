import { Component, computed, inject, signal } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { COMPONENT_LABELS, COMPONENT_ORDER } from '../../data/blood-donor.data';
import { DonationVisit, LabMetric } from '../../models/blood-donor.model';
import { BloodDonorStore, formatIsoDatePl } from '../../state/blood-donor-store';
import { Persona } from '../../state/persona';

@Component({
  selector: 'app-blood-donor-visits',
  imports: [Icon],
  templateUrl: './blood-donor-visits.html',
})
export class BloodDonorVisits {
  protected readonly donor = inject(BloodDonorStore);
  protected readonly person = inject(Persona).person;

  protected readonly componentOptions = COMPONENT_ORDER.map((value) => ({ value, label: COMPONENT_LABELS[value] }));

  protected readonly dateFrom = signal('');
  protected readonly dateTo = signal('');
  protected readonly component = signal('');
  protected readonly centerId = signal('');
  protected readonly selectedVisit = signal<DonationVisit | null>(null);
  protected readonly sheetOpen = signal(false);
  protected readonly showEmployerCert = signal(false);

  protected readonly centerOptions = computed(() => {
    const ids = new Set(this.donor.visits().map((v) => v.centerId));
    return this.donor.allCenters.filter((c) => ids.has(c.id));
  });

  protected readonly componentLabel = computed(() =>
    this.componentOptions.find((o) => o.value === this.component())?.label ?? 'Rodzaj',
  );

  protected readonly centerLabel = computed(
    () => this.donor.allCenters.find((c) => c.id === this.centerId())?.shortName ?? 'RCKiK',
  );

  protected readonly hasFilters = computed(
    () => !!(this.dateFrom() || this.dateTo() || this.component() || this.centerId()),
  );

  protected readonly filteredVisits = computed<readonly DonationVisit[]>(() => {
    const from = this.dateFrom();
    const to = this.dateTo();
    const component = this.component();
    const centerId = this.centerId();
    return this.donor
      .visits()
      .filter(
        (v) =>
          (!from || v.date >= from) &&
          (!to || v.date <= to) &&
          (!component || v.component === component) &&
          (!centerId || v.centerId === centerId),
      );
  });

  protected openVisit(visit: DonationVisit): void {
    this.selectedVisit.set(visit);
    this.showEmployerCert.set(false);
    this.sheetOpen.set(true);
  }

  protected closeVisit(): void {
    this.sheetOpen.set(false);
  }

  protected clearFilters(): void {
    this.dateFrom.set('');
    this.dateTo.set('');
    this.component.set('');
    this.centerId.set('');
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected openPicker(event: Event): void {
    const input = event.target as HTMLInputElement & { showPicker?: () => void };
    try {
      input.showPicker?.();
    } catch {
      // Ignoruj ograniczenia przeglądarki przy programowym otwarciu kalendarza.
    }
  }

  protected formatDate(iso: string): string {
    return formatIsoDatePl(iso);
  }

  protected formatNum(value: number): string {
    return value.toFixed(2).replace('.', ',');
  }

  protected dotPercent(metric: LabMetric): number {
    const span = metric.max - metric.min || 1;
    const ratio = (metric.value - metric.min) / span;
    const pct = 15 + ratio * 70;
    return Math.max(8, Math.min(92, Math.round(pct)));
  }

  protected hemoglobinPercent(val: number): number {
    const min = this.donor.profile?.gender === 'K' ? 12.5 : 13.5;
    const max = this.donor.profile?.gender === 'K' ? 16.5 : 18.0;
    const ratio = (val - min) / (max - min);
    return Math.max(8, Math.min(92, Math.round(15 + ratio * 70)));
  }

  protected hemoglobinRange(): string {
    return this.donor.profile?.gender === 'K' ? '12,50 – 16,50 g/dL' : '13,50 – 18,00 g/dL';
  }

  protected certCode(visit: DonationVisit): string {
    return `RCK-${visit.visitNumber}-${visit.date.replaceAll('-', '')}`;
  }
}
