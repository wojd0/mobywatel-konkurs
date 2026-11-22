import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { dayDate, hourMinuteSecond, statusTime } from './format';

@Service()
export class Clock {
  private readonly current = signal(new Date());

  readonly now = this.current.asReadonly();
  readonly status = computed(() => statusTime(this.current()));
  readonly detail = computed(() => 'Czas: ' + hourMinuteSecond(this.current()) + ' ' + dayDate(this.current()));

  constructor() {
    const timer = setInterval(() => this.current.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
