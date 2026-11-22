import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { Assistant } from '../../assistant/assistant';
import { PhoneUi } from '../../state/phone-ui';

@Component({
  selector: 'form[app-composer]',
  imports: [FormField],
  templateUrl: './composer.html',
  host: { autocomplete: 'off', '(submit)': 'submit($event)' },
})
export class Composer {
  protected readonly ui = inject(PhoneUi);
  private readonly assistant = inject(Assistant);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('prompt');

  protected readonly draft = signal({ text: '' });
  protected readonly draftForm = form(this.draft);

  constructor() {
    afterNextRender(() => this.ui.registerInput(this.input().nativeElement));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const text = this.draft().text.trim();
    this.draft.set({ text: '' });
    this.assistant.send(text);
  }

  protected focus(): void {
    this.assistant.enterChat();
  }

  protected camera(): void {
    this.assistant.camera();
  }

  protected microphone(): void {
    void this.assistant.microphone();
  }
}
