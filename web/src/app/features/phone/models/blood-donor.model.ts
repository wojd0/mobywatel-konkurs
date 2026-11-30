import { PersonId } from './person.model';

export type BloodGroup = '0 RhD-' | '0 RhD+' | 'A RhD-' | 'A RhD+' | 'B RhD-' | 'B RhD+' | 'AB RhD-' | 'AB RhD+';

export type StockLevel = 'krytyczny' | 'niski' | 'sredni' | 'optymalny';

export type DonationComponent = 'krew_pelna' | 'plytki' | 'osocze' | 'granulocyty';

export interface RckikCenter {
  id: string;
  name: string;
  shortName: string;
  city: string;
  address: string;
  hours: string;
  stocks: Readonly<Record<BloodGroup, StockLevel>>;
  slots: readonly string[];
  bookingMinOffsetDays: number;
  bookingMaxSpanDays: number;
  dailySlotPools: readonly (readonly string[])[];
}

export interface LabMetric {
  name: string;
  shortName: string;
  value: number;
  unit: string;
  min: number;
  max: number;
}

export interface DonationVisit {
  id: string;
  visitNumber: number;
  date: string;
  centerId: string;
  centerName: string;
  component: DonationComponent;
  componentLabel: string;
  volumeMl: number;
  equivalentMl: number;
  hemoglobin: number;
  fullMorphology?: readonly LabMetric[];
}

export interface BookedAppointment {
  id: string;
  date: string;
  time: string;
  centerId: string;
  centerName: string;
  component: DonationComponent;
  componentLabel: string;
}

export interface ZkMedicine {
  name: string;
  substance: string;
  category: string;
  note: string;
}

export interface DonorProfile {
  personId: PersonId;
  gender: 'K' | 'M';
  cardNumber: string;
  bloodGroup: BloodGroup;
  favoriteCenterId: string;
  basePriorEquivalentMl: number;
  totalDonationsCount: number;
  zhdkInitiallyIssued: boolean;
  visits: readonly DonationVisit[];
}

export interface ComponentEligibility {
  component: DonationComponent;
  label: string;
  eligible: boolean;
  earliestDate: string;
  daysRemaining: number;
}

export interface BadgeThreshold {
  id: 'zhdk3' | 'zhdk2' | 'zhdk1' | 'zzn';
  name: string;
  shortName: string;
  liters: number;
}

export interface BadgeProgress {
  currentLiters: number;
  unlockedBadges: readonly BadgeThreshold[];
  highestUnlocked: BadgeThreshold | null;
  nextBadge: BadgeThreshold | null;
  nextTargetLiters: number;
  percent: number;
}

export interface CenterYearBreakdown {
  centerName: string;
  liters: number;
  count: number;
}

export interface YearSummary {
  year: number;
  totalLiters: number;
  pitDeductionPln: number;
  byCenter: readonly CenterYearBreakdown[];
}
