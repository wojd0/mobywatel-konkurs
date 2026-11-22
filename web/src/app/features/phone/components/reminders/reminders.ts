import { Component, inject } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { Persona } from '../../state/persona';

@Component({
  selector: 'section[app-reminders]',
  imports: [Icon],
  templateUrl: './reminders.html',
})
export class Reminders {
  private readonly assistant = inject(Assistant);
  protected readonly tiles = inject(Persona).person.tiles;

  protected open(): void {
    this.assistant.openTodo();
  }
}
