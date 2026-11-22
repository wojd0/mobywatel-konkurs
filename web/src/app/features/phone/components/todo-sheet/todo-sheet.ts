import { Component, inject } from '@angular/core';
import { Icon } from '../../../../shared/icon/icon';
import { Assistant } from '../../assistant/assistant';
import { Tile } from '../../models/person.model';
import { Persona } from '../../state/persona';
import { PhoneUi } from '../../state/phone-ui';

@Component({
  selector: 'div[app-todo-sheet]',
  imports: [Icon],
  templateUrl: './todo-sheet.html',
  host: { '[attr.aria-hidden]': '!ui.todoOpen()' },
})
export class TodoSheet {
  protected readonly ui = inject(PhoneUi);
  private readonly assistant = inject(Assistant);
  protected readonly tiles = inject(Persona).person.tiles;

  protected close(): void {
    this.assistant.closeTodo();
  }

  protected open(tile: Tile): void {
    this.assistant.openTile(tile);
  }

  protected askAll(): void {
    this.assistant.askAboutAll();
  }
}
