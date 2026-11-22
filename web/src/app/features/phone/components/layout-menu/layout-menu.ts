import { Component, inject, input } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { LAYOUT_OPTIONS, LayoutVariant } from '../../data/layouts';
import { Person } from '../../models/person.model';
import { Persona } from '../../state/persona';
import { PhoneUi } from '../../state/phone-ui';

@Component({
  selector: 'app-layout-menu',
  imports: [Icon],
  templateUrl: './layout-menu.html',
})
export class LayoutMenu {
  protected readonly ui = inject(PhoneUi);
  protected readonly persona = inject(Persona);
  private readonly assistant = inject(Assistant);

  readonly titleTop = input<number | null>(null);

  protected readonly layouts = LAYOUT_OPTIONS;

  protected toggle(): void {
    this.assistant.toggleMenu();
  }

  protected close(): void {
    this.ui.menuOpen.set(false);
  }

  protected selectLayout(variant: LayoutVariant): void {
    if (variant !== this.ui.variant()) {
      this.ui.selectVariant(variant);
    }
    this.close();
  }

  protected selectPerson(person: Person): void {
    if (person.id === this.persona.person.id) {
      this.close();
      return;
    }
    this.persona.switchTo(person.id);
  }

  protected city(person: Person): string {
    return person.opis.split(',')[0];
  }
}
