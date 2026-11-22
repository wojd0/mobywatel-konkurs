import { InfoCardSpec, VehicleBanner } from './chat.model';
import { Row } from './person.model';

export interface AgentConfirmation {
  id: string;
  ok: boolean;
  wynik?: Record<string, unknown> | null;
}

export interface AgentRequest {
  conv: number;
  messages: unknown[];
  stan: unknown;
  osoba: string;
  lang: string;
  confirm?: AgentConfirmation;
}

export interface AgentTextEvent {
  t: 'text';
  html: string;
  plain?: string;
}

export interface AgentCardEvent extends InfoCardSpec {
  t: 'card';
}

export interface AgentQrEvent {
  t: 'qr';
  title: string;
  code: string;
  after?: InfoCardSpec;
}

export interface AgentDocEvent {
  t: 'doc';
  id: string;
}

export interface AgentChipsEvent {
  t: 'chips' | 'multi';
  opcje: string[];
  mow?: string;
}

export interface AgentQrFlowEvent {
  t: 'qrflow';
  id: string;
  mode?: 'scan' | string;
  kto?: string;
  dok?: string;
  cel?: string;
}

export interface AgentEndEvent {
  t: 'koniec';
}

export interface AgentConfirmEvent {
  t: 'confirm';
  id: string;
  icon?: string;
  title?: string;
  source?: string;
  rows?: Row[];
  note?: string;
  body?: string;
  label?: string;
  pojazd?: VehicleBanner | null;
  tl?: boolean | number;
  mow?: string;
}

export type AgentEvent =
  | AgentTextEvent
  | AgentCardEvent
  | AgentQrEvent
  | AgentDocEvent
  | AgentChipsEvent
  | AgentQrFlowEvent
  | AgentEndEvent
  | AgentConfirmEvent;

export interface AgentResponse {
  messages: unknown[];
  stan: unknown;
  events?: AgentEvent[];
  czeka?: unknown;
  error?: string;
}

export interface AgentHealth {
  agent: boolean;
  stt?: boolean;
  tts?: boolean;
  provider?: string;
  model?: string;
  blokada?: boolean;
}
