export function readStorage(storage: () => Storage | undefined, key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStorage(storage: () => Storage | undefined, key: string, value: string): void {
  try {
    storage()?.setItem(key, value);
  } catch {}
}

export function vibrate(navigator: Navigator | undefined, pattern: number | number[]): void {
  try {
    navigator?.vibrate?.(pattern);
  } catch {}
}
