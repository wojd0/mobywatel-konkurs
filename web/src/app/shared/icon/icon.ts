import { Directive, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ICONS, isIconName } from './icons';

@Directive({
  selector: 'svg[appIcon]',
  host: {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    '[attr.stroke-width]': 'width()',
    '[innerHTML]': 'markup()',
  },
})
export class Icon {
  private readonly sanitizer = inject(DomSanitizer);

  readonly appIcon = input.required<string>();
  readonly width = input(1.7);

  protected readonly markup = computed(() => {
    const name = this.appIcon();
    return this.sanitizer.bypassSecurityTrustHtml(isIconName(name) ? ICONS[name] : ICONS.doc);
  });
}
