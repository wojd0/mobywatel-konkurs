import { IconName } from '../../../shared/icon/icons';

export type Row = readonly [string, string];

export type DocumentId = 'dowod' | 'kdr' | 'hdk' | 'pj' | 'auto' | 'leg';

export interface VehicleRef {
  plate: string;
  model: string;
  kolor: string;
}

export interface WalletDocument {
  id: DocumentId;
  name: string;
  img: string;
  strip: string;
  sub: string;
  alert?: string;
  photo?: boolean;
  bloodGroup?: string;
  holder: string;
  line: string;
  f: readonly Row[];
  rows: readonly Row[];
  screen?: string;
  plate?: string;
  model?: string;
  kolor?: string;
  who?: string;
  more?: readonly VehicleRef[];
}

export type TileKey = 'letter' | 'oc' | 'pay' | 'renew' | 'todo' | 'blood';

export interface Tile {
  i: IconName;
  h: string;
  d: string;
  k: TileKey;
  u?: boolean;
  s?: string;
  q?: string;
}

export interface PersonData {
  imie_nazwisko: string;
  data_urodzenia: string;
  pesel: string;
  dowod: string;
  nr_dowodu: string;
  pelnoletnosc: string;
  prawo_jazdy: string;
  pojazd: string;
  pojazd_model: string;
  pojazd_kolor: string;
  oc: string;
  adres: string;
  krwiodawca?: string;
  grupa_krwi?: string;
}

export type PersonId = 'marta' | 'jan' | 'ewa' | 'kacper';

export interface Person {
  id: PersonId;
  plec: 'K' | 'M';
  imie: string;
  nazwisko: string;
  wolacz: string;
  opis: string;
  docs: readonly WalletDocument[];
  tiles: readonly Tile[];
  moje: PersonData;
  sugg: readonly Row[];
  ask: Partial<Record<DocumentId, string>>;
}
