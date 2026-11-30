import { Scope, ScopeKey } from '../models/znak.model';

export const SCOPES: Readonly<Record<ScopeKey, Scope>> = {
  tozsamosc: { nazwa: 'Tożsamość', pola: [['Zdjęcie', 'foto'], ['Imię i nazwisko', 'imie_nazwisko'], ['Data urodzenia', 'data_urodzenia'], ['PESEL', 'pesel'], ['Dowód osobisty', 'dowod']] },
  pelnoletnosc: { nazwa: 'Pełnoletność', pola: [['Zdjęcie', 'foto'], ['Pełnoletność', 'pelnoletnosc']] },
  prawo_jazdy: { nazwa: 'Prawo jazdy', pola: [['Zdjęcie', 'foto'], ['Imię i nazwisko', 'imie_nazwisko'], ['Prawo jazdy', 'prawo_jazdy']] },
  mstluczka: { nazwa: 'Dane do oświadczenia', pola: [['Kierowca', 'imie_nazwisko'], ['Pojazd', 'pojazd'], ['OC', 'oc'], ['Prawo jazdy', 'prawo_jazdy']] },
  krwiodawca: { nazwa: 'mDawca Krwi', pola: [['Zdjęcie', 'foto'], ['Imię i nazwisko', 'imie_nazwisko'], ['Grupa krwi', 'grupa_krwi'], ['mDawca Krwi', 'krwiodawca']] },
};

export const SELECTABLE_SCOPES: readonly ScopeKey[] = ['tozsamosc', 'pelnoletnosc', 'prawo_jazdy', 'krwiodawca'];

export function isScopeKey(value: string | null | undefined): value is ScopeKey {
  return !!value && value in SCOPES;
}
