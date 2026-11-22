import { UrlMatchResult, UrlSegment, Routes } from '@angular/router';
import { isLanguage } from './core/i18n/languages';

const loadPhone = () => import('./features/phone/phone').then((m) => m.Phone);
const loadKomputer = () => import('./features/komputer/komputer').then((m) => m.Komputer);

function localized(page: string) {
  return (segments: UrlSegment[]): UrlMatchResult | null => {
    if (segments.length === 2 && isLanguage(segments[0].path) && segments[1].path === page) {
      return { consumed: segments, posParams: { lang: segments[0] } };
    }
    return null;
  };
}

export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'mObywatel', loadComponent: loadPhone },
  { path: 'aplikacja', title: 'mObywatel', loadComponent: loadPhone },
  { path: 'komputer', title: 'Autoplus: rezerwacja', loadComponent: loadKomputer },
  { matcher: localized('aplikacja'), title: 'mObywatel', loadComponent: loadPhone },
  { matcher: localized('komputer'), title: 'Autoplus: rezerwacja', loadComponent: loadKomputer },
  { path: '**', redirectTo: '' },
];
