import { Component, computed, inject } from '@angular/core';
import { Assistant } from '../../assistant/assistant';
import { ChatStore } from '../../chat/chat-store';
import { PhoneUi, VOICE_STATE_TEXT } from '../../state/phone-ui';
import { ChatCard } from '../chat-card/chat-card';

@Component({
  selector: 'section[app-voice-panel]',
  imports: [ChatCard],
  templateUrl: './voice-panel.html',
  host: { '[attr.data-vs]': 'ui.voiceState()' },
})
export class VoicePanel {
  protected readonly ui = inject(PhoneUi);
  protected readonly chat = inject(ChatStore);
  private readonly assistant = inject(Assistant);

  protected readonly stateText = computed(() => VOICE_STATE_TEXT[this.ui.voiceState()] ?? '');

  protected tap(): void {
    this.assistant.tapVoiceMicrophone();
  }

  protected keyboard(): void {
    this.assistant.typeInstead();
  }
}
