import { PersonData } from './person.model';

export type ScopeKey = 'tozsamosc' | 'pelnoletnosc' | 'prawo_jazdy' | 'mstluczka' | 'krwiodawca';

export type ScopeField = keyof PersonData | 'foto';

export interface Scope {
  nazwa: string;
  pola: readonly (readonly [string, ScopeField])[];
}

export interface FlowResult {
  ok: boolean;
  wynik?: Record<string, unknown> | null;
}
