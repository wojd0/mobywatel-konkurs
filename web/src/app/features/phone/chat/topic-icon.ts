import { normalize } from '../../../core/text/normalize';
import { IconName } from '../../../shared/icon/icons';

const TOPICS: readonly (readonly [RegExp, IconName])[] = [
  [/krwiodaw|krew|krwi|donacj|rckik|zhdk|osocz|plytk|grupa krwi/, 'drop'],
  [/portfel|zgubil|ukrad|zastrz/, 'shield'],
  [/stluczk|kolizj|wypadek|auto|samoch|pojazd|\boc\b|ubezpiecz/, 'car'],
  [/urodzi|dzieck|noworod/, 'baby'],
  [/sms|oszust|dziwn|podejrz/, 'alert'],
  [/skrzynk|pismo|doreczen|urzedu/, 'mail'],
  [/podatek|zaplac|oplat|kdr|duzej rodziny/, 'coin'],
  [/punkt/, 'clock'],
  [/dowod|pesel/, 'id'],
  [/zalatwienia|przypomn/, 'bell'],
];

export function topicIcon(text: string): IconName {
  const normalized = normalize(text);
  return TOPICS.find(([pattern]) => pattern.test(normalized))?.[1] ?? 'doc';
}

export function conversationTitle(text: string): string {
  return text.replace(/^📷\s*/, 'Zdjęcie: ');
}
