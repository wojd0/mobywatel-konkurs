import { TestBed } from '@angular/core/testing';
import { DONOR_PROFILES, RCKIK_CENTERS } from '../data/blood-donor.data';
import { DonationVisit } from '../models/blood-donor.model';
import { PersonId } from '../models/person.model';
import {
  BloodDonorStore,
  computeBadgeProgress,
  computeBookingWindow,
  computeEligibility,
  computeSlotsForDay,
  computeYearSummary,
} from './blood-donor-store';
import { Persona } from './persona';

function setupTest({
  personId = 'jan' as PersonId,
  visits = DONOR_PROFILES.jan?.visits ?? ([] as readonly DonationVisit[]),
  todayIso = '2026-11-30',
} = {}) {
  const personaStub = { person: { id: personId } };
  TestBed.configureTestingModule({
    providers: [{ provide: Persona, useValue: personaStub }, BloodDonorStore],
  });
  return {
    store: TestBed.inject(BloodDonorStore),
    visits,
    todayIso,
  };
}

describe('BloodDonorStore and helpers', () => {
  it('computes coherent deferral intervals 35 days after whole blood', () => {
    const { visits, todayIso } = setupTest({ todayIso: '2026-11-30' });

    const eligibility = computeEligibility(visits, todayIso);
    const byComponent = Object.fromEntries(eligibility.map((e) => [e.component, e]));

    expect(byComponent['krew_pelna'].eligible).toBe(false);
    expect(byComponent['krew_pelna'].daysRemaining).toBe(21);
    expect(byComponent['krew_pelna'].earliestDate).toBe('2026-12-21');
    expect(byComponent['osocze'].eligible).toBe(true);
    expect(byComponent['plytki'].eligible).toBe(true);
    expect(byComponent['granulocyty'].eligible).toBe(true);
  });

  it('marks all components eligible once 56 days have elapsed', () => {
    const { visits, todayIso } = setupTest({ todayIso: '2026-12-21' });

    const eligibility = computeEligibility(visits, todayIso);

    expect(eligibility.every((e) => e.eligible)).toBe(true);
  });

  it('uses distinct statutory ZHDK badge thresholds for men and women', () => {
    setupTest();

    const male = computeBadgeProgress(8.8, 'M');
    const female = computeBadgeProgress(5.4, 'K');
    const maxed = computeBadgeProgress(22.0, 'M');

    expect(male.highestUnlocked?.id).toBe('zhdk3');
    expect(male.nextBadge?.id).toBe('zhdk2');
    expect(male.nextTargetLiters).toBe(12);
    expect(male.percent).toBe(73);
    expect(female.highestUnlocked?.id).toBe('zhdk3');
    expect(female.nextBadge?.id).toBe('zhdk2');
    expect(female.nextTargetLiters).toBe(10);
    expect(maxed.nextBadge).toBeNull();
    expect(maxed.percent).toBe(100);
  });

  it('aggregates 2026 donations across Krakow and Wodzislaw Slaski for PIT relief', () => {
    const { visits } = setupTest();

    const summary = computeYearSummary(visits, 2026);

    expect(summary.totalLiters).toBe(2);
    expect(summary.pitDeductionPln).toBe(260);
    expect(summary.byCenter.map((c) => c.centerName)).toContain('TO Wodzisław Śląski (RCKiK Racibórz)');
    expect(summary.byCenter.map((c) => c.centerName)).toContain('RCKiK w Krakowie');
  });

  it('books and cancels an appointment and updates reminder tiles', () => {
    const { store } = setupTest({ personId: 'jan' });

    const booking = store.bookAppointment({
      centerId: 'wodzislaw',
      component: 'osocze',
      date: '2026-12-03',
      time: '09:00',
    });

    expect(store.bookedAppointments().length).toBe(1);
    expect(store.bookedAppointmentTiles()[0].d).toBe('03.12.2026, 09:00');
    expect(store.bookedAppointmentTiles()[0].s).toContain('Wodzisław Śląski');

    store.cancelAppointment(booking.id);

    expect(store.bookedAppointments().length).toBe(0);
    expect(store.bookedAppointmentTiles().length).toBe(0);
  });

  it('computes distinct booking windows per RCKiK center respecting whole-blood deferral', () => {
    const { todayIso } = setupTest({ todayIso: '2026-11-30' });
    const krakow = RCKIK_CENTERS.find((c) => c.id === 'krakow')!;
    const wodzislaw = RCKIK_CENTERS.find((c) => c.id === 'wodzislaw')!;
    const lublin = RCKIK_CENTERS.find((c) => c.id === 'lublin')!;

    const krakowWindow = computeBookingWindow(krakow, '2026-12-21', todayIso);
    const wodzislawWindow = computeBookingWindow(wodzislaw, '2026-12-21', todayIso);
    const lublinWindow = computeBookingWindow(lublin, '2026-11-30', todayIso);

    expect(krakowWindow).toEqual({ minDate: '2026-12-21', maxDate: '2027-01-11' });
    expect(wodzislawWindow).toEqual({ minDate: '2026-12-23', maxDate: '2027-01-06' });
    expect(lublinWindow).toEqual({ minDate: '2026-12-06', maxDate: '2026-12-23' });
  });

  it('returns different registration time slots for consecutive days in the same center', () => {
    setupTest();
    const krakow = RCKIK_CENTERS[0];

    const dayOne = computeSlotsForDay(krakow, '2026-12-21');
    const dayTwo = computeSlotsForDay(krakow, '2026-12-22');

    expect(dayOne.length).toBeGreaterThan(0);
    expect(dayTwo.length).toBeGreaterThan(0);
    expect(dayOne).not.toEqual(dayTwo);
  });
});
