import { Service, computed, inject, signal } from '@angular/core';
import {
  BLOOD_DEMO_TODAY,
  COMPONENT_LABELS,
  COMPONENT_ORDER,
  DONOR_PROFILES,
  RCKIK_CENTERS,
  ZHDK_THRESHOLDS,
} from '../data/blood-donor.data';
import {
  BadgeProgress,
  BookedAppointment,
  CenterYearBreakdown,
  ComponentEligibility,
  DonationComponent,
  DonationVisit,
  DonorProfile,
  RckikCenter,
  YearSummary,
} from '../models/blood-donor.model';
import { Tile } from '../models/person.model';
import { Persona } from './persona';

const MS_PER_DAY = 86_400_000;

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDatePl(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function addDaysIso(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  return Math.round((parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime()) / MS_PER_DAY);
}

export function formatLitersPl(liters: number): string {
  return liters.toFixed(2).replace('.', ',');
}

export function computeEligibility(visits: readonly DonationVisit[], todayIso: string = BLOOD_DEMO_TODAY): ComponentEligibility[] {
  const sorted = [...visits].sort((a, b) => b.date.localeCompare(a.date));
  const latestWhole = sorted.find((v) => v.component === 'krew_pelna');
  const latestPlatelets = sorted.find((v) => v.component === 'plytki');
  const latestPlasma = sorted.find((v) => v.component === 'osocze');
  const latestGran = sorted.find((v) => v.component === 'granulocyty');

  const maxDate = (candidates: (string | null)[]): string => {
    const valid = candidates.filter((c): c is string => !!c);
    if (!valid.length) {
      return todayIso;
    }
    return valid.reduce((a, b) => (a > b ? a : b));
  };

  const gateFor = (component: DonationComponent): string => {
    switch (component) {
      case 'krew_pelna':
        return maxDate([
          latestWhole ? addDaysIso(latestWhole.date, 56) : null,
          latestPlatelets ? addDaysIso(latestPlatelets.date, 28) : null,
          latestPlasma ? addDaysIso(latestPlasma.date, 14) : null,
          latestGran ? addDaysIso(latestGran.date, 28) : null,
        ]);
      case 'plytki':
      case 'granulocyty':
        return maxDate([
          latestWhole ? addDaysIso(latestWhole.date, 28) : null,
          latestPlatelets ? addDaysIso(latestPlatelets.date, 28) : null,
          latestPlasma ? addDaysIso(latestPlasma.date, 14) : null,
          latestGran ? addDaysIso(latestGran.date, 28) : null,
        ]);
      case 'osocze':
        return maxDate([
          latestWhole ? addDaysIso(latestWhole.date, 28) : null,
          latestPlatelets ? addDaysIso(latestPlatelets.date, 14) : null,
          latestPlasma ? addDaysIso(latestPlasma.date, 14) : null,
          latestGran ? addDaysIso(latestGran.date, 14) : null,
        ]);
    }
  };

  return COMPONENT_ORDER.map((component) => {
    const earliest = gateFor(component);
    const remaining = Math.max(0, diffDaysIso(todayIso, earliest));
    return {
      component,
      label: COMPONENT_LABELS[component],
      eligible: remaining === 0,
      earliestDate: remaining === 0 ? todayIso : earliest,
      daysRemaining: remaining,
    };
  });
}

export function computeBadgeProgress(totalLiters: number, gender: 'K' | 'M'): BadgeProgress {
  const thresholds = ZHDK_THRESHOLDS[gender];
  const unlockedBadges = thresholds.filter((t) => totalLiters >= t.liters);
  const highestUnlocked = unlockedBadges.length ? unlockedBadges[unlockedBadges.length - 1] : null;
  const nextBadge = thresholds.find((t) => totalLiters < t.liters) ?? null;
  const nextTargetLiters = nextBadge ? nextBadge.liters : thresholds[thresholds.length - 1].liters;
  const percent = nextBadge ? Math.min(100, Math.round((totalLiters / nextTargetLiters) * 100)) : 100;
  return {
    currentLiters: totalLiters,
    unlockedBadges,
    highestUnlocked,
    nextBadge,
    nextTargetLiters,
    percent,
  };
}

export function computeYearSummary(visits: readonly DonationVisit[], year: number): YearSummary {
  const prefix = `${year}-`;
  const matching = visits.filter((v) => v.date.startsWith(prefix));
  const map = new Map<string, { equivalentMl: number; count: number }>();
  let totalMl = 0;

  for (const visit of matching) {
    totalMl += visit.equivalentMl;
    const prev = map.get(visit.centerName) ?? { equivalentMl: 0, count: 0 };
    map.set(visit.centerName, {
      equivalentMl: prev.equivalentMl + visit.equivalentMl,
      count: prev.count + 1,
    });
  }

  const byCenter: CenterYearBreakdown[] = [...map.entries()].map(([centerName, data]) => ({
    centerName,
    liters: data.equivalentMl / 1000,
    count: data.count,
  }));
  const totalLiters = totalMl / 1000;
  return {
    year,
    totalLiters,
    pitDeductionPln: Math.round(totalLiters * 130 * 100) / 100,
    byCenter,
  };
}

export function computeBookingWindow(
  center: RckikCenter,
  wholeBloodEarliestIso: string,
  todayIso: string = BLOOD_DEMO_TODAY,
): { minDate: string; maxDate: string } {
  const minFuture = addDaysIso(todayIso, 1);
  const baseMin = wholeBloodEarliestIso > minFuture ? wholeBloodEarliestIso : minFuture;
  const minDate = addDaysIso(baseMin, center.bookingMinOffsetDays);
  const maxDate = addDaysIso(minDate, center.bookingMaxSpanDays);
  return { minDate, maxDate };
}

export function computeSlotsForDay(center: RckikCenter, isoDate: string): readonly string[] {
  const pools = center.dailySlotPools;
  if (!pools.length) {
    return center.slots;
  }
  if (!isoDate) {
    return pools[0];
  }
  const dayNumber = Math.floor(parseIsoDate(isoDate).getTime() / MS_PER_DAY);
  const index = ((dayNumber % pools.length) + pools.length) % pools.length;
  return pools[index];
}

@Service({ autoProvided: false })
export class BloodDonorStore {
  private readonly persona = inject(Persona);
  private readonly baseProfile = DONOR_PROFILES[this.persona.person.id] ?? null;
  private bookingCounter = 1;

  readonly profile: DonorProfile | null = this.baseProfile;
  readonly hasProfile = !!this.baseProfile;
  readonly allCenters: readonly RckikCenter[] = RCKIK_CENTERS;

  readonly favoriteCenterId = signal(this.baseProfile?.favoriteCenterId ?? RCKIK_CENTERS[0].id);
  readonly zhdkIssued = signal(this.baseProfile?.zhdkInitiallyIssued ?? false);
  readonly bookedAppointments = signal<readonly BookedAppointment[]>([]);

  readonly favoriteCenter = computed<RckikCenter>(() => {
    const id = this.favoriteCenterId();
    return RCKIK_CENTERS.find((c) => c.id === id) ?? RCKIK_CENTERS[0];
  });

  readonly visits = computed<readonly DonationVisit[]>(() => this.profile?.visits ?? []);

  readonly totalEquivalentMl = computed(() => {
    if (!this.profile) {
      return 0;
    }
    return this.profile.basePriorEquivalentMl + this.profile.visits.reduce((sum, v) => sum + v.equivalentMl, 0);
  });

  readonly totalLiters = computed(() => this.totalEquivalentMl() / 1000);

  readonly totalDonations = computed(() => this.profile?.totalDonationsCount ?? 0);

  readonly eligibility = computed<readonly ComponentEligibility[]>(() => computeEligibility(this.visits()));

  readonly badgeProgress = computed<BadgeProgress | null>(() => {
    if (!this.profile) {
      return null;
    }
    return computeBadgeProgress(this.totalLiters(), this.profile.gender);
  });

  readonly latestVisit = computed<DonationVisit | null>(() => this.visits()[0] ?? null);

  readonly bookedAppointmentTiles = computed<readonly Tile[]>(() =>
    this.bookedAppointments().map((appt) => ({
      i: 'calendar',
      h: `Wizyta: ${appt.componentLabel}`,
      d: `${formatIsoDatePl(appt.date)}, ${appt.time}`,
      k: 'blood',
      u: true,
      s: appt.centerName,
      q: 'Kiedy mogę znowu oddać krew?',
    })),
  );

  yearSummary(year: number): YearSummary {
    return computeYearSummary(this.visits(), year);
  }

  bookAppointment(input: { centerId: string; component: DonationComponent; date: string; time: string }): BookedAppointment {
    const center = RCKIK_CENTERS.find((c) => c.id === input.centerId) ?? this.favoriteCenter();
    const appointment: BookedAppointment = {
      id: `appt-${this.bookingCounter++}`,
      centerId: center.id,
      centerName: center.name,
      component: input.component,
      componentLabel: COMPONENT_LABELS[input.component],
      date: input.date,
      time: input.time,
    };
    this.bookedAppointments.update((list) => [appointment, ...list]);
    return appointment;
  }

  cancelAppointment(id: string): void {
    this.bookedAppointments.update((list) => list.filter((a) => a.id !== id));
  }
}
