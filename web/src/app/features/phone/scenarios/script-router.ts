import { normalize } from '../../../core/text/normalize';
import { DocumentId } from '../models/person.model';

export type ScriptTopic =
  | { kind: 'doc'; doc: DocumentId }
  | {
      kind:
        | 'dowodWaz'
        | 'pesel'
        | 'znaleziony'
        | 'portfel'
        | 'stluczka'
        | 'auto'
        | 'dziecko'
        | 'sms'
        | 'punkty'
        | 'letter'
        | 'oc'
        | 'pay'
        | 'kdr'
        | 'todo'
        | 'fallback';
    };

const DOCUMENT_TOPICS: readonly (readonly [RegExp, DocumentId])[] = [
  [/pokaz.*(dowod|mdowod)/, 'dowod'],
  [/pokaz.*(prawo|prawk)/, 'pj'],
  [/pokaz.*(auto|pojazd|samoch)/, 'auto'],
  [/pokaz.*(kdr|duzej rodziny)/, 'kdr'],
];

const TOPICS: readonly (readonly [RegExp, Exclude<ScriptTopic['kind'], 'doc'>])[] = [
  [/dowod.*(waz|traci)|waznosc dowodu/, 'dowodWaz'],
  [/zastrz.*pesel/, 'pesel'],
  [/znalaz|odblok\w* dowod/, 'znaleziony'],
  [/portfel|zgubil|ukradl|ukradzi|zastrz/, 'portfel'],
  [/stluczk|kolizj|wypadek|stluk|uderzyl|obtar/, 'stluczka'],
  [/kupuj|uzywan|historia pojazdu|sprawdz (auto|samoch)|kupic auto/, 'auto'],
  [/urodzil|urodzi|noworod|urodzenie/, 'dziecko'],
  [/sms|phishing|oszust|dziwn|podejrzan/, 'sms'],
  [/punkt/, 'punkty'],
  [/skrzynk|pismo|list z urzedu|e-doreczen/, 'letter'],
  [/\boc\b|ubezpiecz/, 'oc'],
  [/podatek|zaplac|oplac|oplat/, 'pay'],
  [/duzej rodziny|\bkdr\b/, 'kdr'],
  [/do zalatwienia|co mam|zaleg|przypomn|sprawy|powiadom/, 'todo'],
];

export function matchScriptTopic(text: string): ScriptTopic {
  const normalized = normalize(text);
  const doc = DOCUMENT_TOPICS.find(([pattern]) => pattern.test(normalized));
  if (doc) {
    return { kind: 'doc', doc: doc[1] };
  }
  const topic = TOPICS.find(([pattern]) => pattern.test(normalized));
  return { kind: topic ? topic[1] : 'fallback' };
}
