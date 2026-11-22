export type ZnakRow = readonly [string, string];

export interface ZnakOwner {
  dev: string | null;
  kind?: 'web' | 'telefon';
  kto?: string;
  cel?: string;
  zakres?: readonly ZnakRow[] | null;
}

export interface TransferPayload {
  od: string;
  foto: string;
  cel?: string;
  rows: readonly ZnakRow[];
  pojazd: { model: string; kolor: string } | null;
}

export interface ReceivedTransfer {
  ok: boolean;
  dane: TransferPayload | null;
  t?: number;
}

export interface BeatResponse {
  otrzymane?: ReceivedTransfer[];
  skanuje?: boolean;
  zmien?: boolean;
}
