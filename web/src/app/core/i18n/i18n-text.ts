export type Dictionary = Record<string, string>;

const NUMBERS = /\d+(?:[.,:/]\d+)*/g;

export function toTemplate(text: string): [string, string[]] {
  const numbers: string[] = [];
  const template = text.replace(NUMBERS, (match) => {
    numbers.push(match);
    return '{' + (numbers.length - 1) + '}';
  });
  return [template, numbers];
}

export function fillTemplate(template: string, numbers: readonly string[]): string {
  return template.replace(/\{(\d+)\}/g, (match, index: string) => numbers[+index] ?? match);
}

export function isTranslatable(text: string): boolean {
  return (/\b(OC|PESEL|ZUS|KDR|UFG)\b/.test(text) || /[a-ząćęłńóśźż]/.test(text)) && text.length <= 700;
}

export function translateText(text: string, dictionary: Dictionary): string | null {
  const [template, numbers] = toTemplate(text);
  const translation = dictionary[template];
  return translation ? fillTemplate(translation, numbers) : null;
}
