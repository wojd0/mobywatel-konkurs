import { httpResource } from '@angular/common/http';
import { DOCUMENT, Service, computed, effect, inject } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { languagePrefix } from '../../../core/i18n/languages';
import { ChatStore } from '../chat/chat-store';
import { Conversation } from '../chat/conversation';
import { AgentEvent, AgentHealth, AgentQrFlowEvent, AgentRequest } from '../models/agent.model';
import { Tile } from '../models/person.model';
import { ScriptScenarios } from '../scenarios/script-scenarios';
import { Persona } from '../state/persona';
import { DEFAULT_PLACEHOLDER, PhoneUi } from '../state/phone-ui';
import { ZnakTransfer } from '../znak/znak-transfer';
import { AgentApi } from './agent-api';
import { VoiceIo } from './voice-io';

interface SendOptions {
  chip?: boolean;
  voice?: boolean;
  hidden?: string;
}

const PHOTO_HINT = '[zdjęcie] Zdjęcie dowodu rejestracyjnego pojazdu. Odczyt: numer rejestracyjny WE 4K221, VIN WVWZZZAUZKW118204, data pierwszej rejestracji 14.03.2019, Volkswagen Golf. Właściciel: Marek Zieliński.';

@Service({ autoProvided: false })
export class Assistant {
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18n);
  private readonly ui = inject(PhoneUi);
  private readonly chat = inject(ChatStore);
  private readonly persona = inject(Persona);
  private readonly scripts = inject(ScriptScenarios);
  private readonly znak = inject(ZnakTransfer);
  private readonly voice = inject(VoiceIo);
  private readonly agent = inject(AgentApi);
  private readonly scriptOnly = /tryb=skrypt/.test(this.document.location.search);
  private calls = 0;
  private farewell = false;
  private nextVoice = false;

  readonly health = httpResource<AgentHealth>(() => (this.scriptOnly ? undefined : { url: '/api/health', cache: 'no-store' }));
  readonly agentMode = computed(() => this.health.hasValue() && !!this.health.value()?.agent);

  constructor() {
    effect((onCleanup) => {
      if (!this.agentMode()) {
        return;
      }
      const unlock = () => this.voice.audioContext();
      this.document.addEventListener('pointerdown', unlock, { once: true });
      onCleanup(() => this.document.removeEventListener('pointerdown', unlock));
    });
  }

  enterChat(): void {
    if (!this.ui.chatting()) {
      this.ui.chatting.set(true);
      this.chat.emptyState();
    }
  }

  exitChat(): void {
    if (this.ui.voicing()) {
      this.exitVoice();
    }
    this.closeHistory();
    this.ui.chatting.set(false);
    this.ui.blurInput();
  }

  send(text: string): void {
    if (!text) {
      return;
    }
    this.enterChat();
    void this.chat.act(() => {
      this.chat.addUser(text);
      void this.route(text);
    });
  }

  startTopic(text: string, script?: () => unknown): void {
    if (this.chat.visible().title()) {
      this.newConversation();
    }
    this.enterChat();
    void this.chat.act(() => {
      this.chat.addUser(text);
      if (!this.agentMode() && script) {
        script();
      } else {
        void this.route(text);
      }
    });
  }

  switchTo(conversation: Conversation): void {
    if (this.ui.voicing()) {
      this.exitVoice();
    }
    this.chat.switchTo(conversation);
  }

  newConversation(): void {
    const next = this.chat.newConversation();
    if (next) {
      this.switchTo(next);
    }
  }

  startNewConversation(): void {
    this.closeHistory();
    this.newConversation();
    this.ui.focusInput();
  }

  openHistory(): void {
    if (!this.ui.chatting()) {
      return;
    }
    this.ui.historyOpen.set(true);
  }

  closeHistory(): void {
    this.ui.historyOpen.set(false);
  }

  toggleHistory(): void {
    if (this.ui.historyOpen()) {
      this.closeHistory();
    } else {
      this.openHistory();
    }
  }

  openMenu(): void {
    if (this.ui.chatting()) {
      return;
    }
    this.closeHistory();
    this.ui.menuOpen.set(true);
  }

  toggleMenu(): void {
    if (this.ui.menuOpen()) {
      this.ui.menuOpen.set(false);
    } else {
      this.openMenu();
    }
  }

  openTodo(): void {
    this.ui.todoOpen.set(true);
  }

  closeTodo(): void {
    this.ui.todoOpen.set(false);
  }

  openTile(tile: Tile): void {
    this.closeTodo();
    setTimeout(() => this.startTopic(tile.q || tile.h, () => this.scripts.runTile(tile.k)), 180);
  }

  askAboutAll(): void {
    this.closeTodo();
    setTimeout(() => this.startTopic('Co mam do załatwienia?', () => this.scripts.todo()), 180);
  }

  home(): void {
    if (!this.ui.chatting() && !this.ui.detailOpen()) {
      const prefix = languagePrefix(this.document.location.pathname);
      this.document.location.href = prefix ? '/' + prefix + '/' : '/';
      return;
    }
    this.ui.detailOpen.set(false);
    this.exitChat();
  }

  async microphone(): Promise<void> {
    if (this.agentMode()) {
      this.enterVoice();
      return;
    }
    this.enterChat();
    this.ui.listening.set(true);
    this.ui.placeholder.set('Słucham…');
    await this.chat.sleep(1600);
    this.ui.listening.set(false);
    this.ui.placeholder.set(DEFAULT_PLACEHOLDER);
    this.send('Miałam stłuczkę na parkingu');
  }

  camera(): void {
    this.enterChat();
    void this.chat.act(() => {
      this.chat.addUser('📷 zdjęcie dowodu rejestracyjnego');
      if (this.agentMode()) {
        void this.agentSend('', { hidden: PHOTO_HINT });
      } else {
        void this.scripts.autoPhoto();
      }
    });
  }

  tapVoiceMicrophone(): void {
    if (!this.agentMode()) {
      return;
    }
    this.voice.audioContext();
    if (this.voice.isRecording) {
      this.voice.stopRecording();
      return;
    }
    if (this.voice.isSpeaking) {
      this.voice.stopSpeaking();
      this.listen();
      return;
    }
    const state = this.ui.voiceState();
    if (state === 'think' || state === 'stt') {
      return;
    }
    this.listen();
  }

  typeInstead(): void {
    if (!this.agentMode()) {
      return;
    }
    this.exitVoice();
    setTimeout(() => this.ui.focusInput(), 50);
  }

  enterVoice(): void {
    if (!this.i18n.voice) {
      return;
    }
    this.voice.audioContext();
    void this.voice.prepareFiller();
    this.enterChat();
    this.closeHistory();
    this.ui.voicing.set(true);
    this.ui.blurInput();
    this.ui.voiceHeard.set('');
    this.ui.voiceState.set('idle');
    this.listen();
  }

  exitVoice(): void {
    this.ui.voicing.set(false);
    this.voice.stopRecording(true);
    this.voice.stopSpeaking();
    this.voice.stopFiller();
    this.chat.clearStage();
    this.ui.voiceState.set('idle');
    this.chat.scrollVisible();
  }

  private route(text: string): unknown {
    return this.agentMode() ? this.agentSend(text) : this.scripts.route(text);
  }

  private listen(): void {
    void this.voice.record().then((text) => {
      if (text) {
        this.nextVoice = true;
        this.send(text);
      }
    });
  }

  private afterTurn(): void {
    if (!this.ui.voicing() || this.calls) {
      return;
    }
    const fillerEnd = this.voice.fillerEnd;
    if (fillerEnd) {
      void fillerEnd.then(() => this.afterTurn());
      return;
    }
    if (this.farewell) {
      this.farewell = false;
      this.ui.voiceState.set('idle');
      setTimeout(() => {
        if (this.ui.voicing() && !this.voice.isRecording && !this.voice.isSpeaking) {
          this.exitChat();
        }
      }, 500);
      return;
    }
    if (this.chat.pendingConfirm() || this.znak.active()) {
      this.ui.voiceState.set('wait');
      return;
    }
    this.listen();
  }

  private speak(text: string): void {
    void this.voice.speak(text).then((finished) => {
      if (finished && this.ui.voicing()) {
        this.afterTurn();
      }
    });
  }

  private async agentCall(conversation: Conversation, extra: Partial<AgentRequest>, voice: boolean): Promise<{ error?: string }> {
    this.chat.begin();
    this.calls++;
    this.farewell = false;
    if (this.ui.voicing()) {
      this.ui.voiceState.set('think');
    }
    const removeTyping = this.chat.typing(conversation);
    const result = await this.agent.send({
      conv: conversation.id,
      messages: conversation.api,
      stan: conversation.stan,
      osoba: this.persona.person.id,
      lang: this.i18n.language,
      ...extra,
    });
    this.calls--;
    removeTyping();
    try {
      if (!result.ok) {
        if (this.ui.voicing()) {
          this.ui.voiceState.set('idle');
        }
        return { error: result.error };
      }
      conversation.api = result.response.messages;
      conversation.stan = result.response.stan;
      await this.renderEvents(result.response.events ?? [], voice);
      return {};
    } finally {
      this.chat.settle();
    }
  }

  private async agentSend(text: string, options: SendOptions = {}): Promise<void> {
    const conversation = this.chat.writer();
    const typed = !options.chip;
    let voice = options.voice || this.nextVoice;
    this.nextVoice = false;
    if (typed) {
      conversation.voiceMode = voice;
    } else {
      voice = conversation.voiceMode;
    }
    this.chat.clearStage();
    this.chat.lockOld(conversation);
    conversation.api.push({ role: 'user', content: (voice ? '[głos] ' : '') + (options.hidden || text) });
    const filler = voice && this.ui.voicing() && typed ? setTimeout(() => this.voice.playFiller(), 600) : null;
    const result = await this.agentCall(conversation, {}, voice);
    if (filler) {
      clearTimeout(filler);
    }
    if (result.error) {
      conversation.api.pop();
      console.warn('agent:', result.error);
      await this.scripts.route(text);
    }
  }

  private async agentConfirm(id: string, ok: boolean): Promise<void> {
    const conversation = this.chat.writer();
    const result = await this.agentCall(conversation, { confirm: { id, ok } }, conversation.voiceMode);
    if (result.error) {
      await this.chat.say(ok ? 'Nie udało się połączyć z rejestrem. Spróbuj jeszcze raz za chwilę.' : 'Anulowałem. Nic nie zostało wysłane.');
    }
  }

  private async renderEvents(events: AgentEvent[], voice: boolean): Promise<void> {
    const speech: string[] = [];
    let flow: AgentQrFlowEvent | null = null;
    for (const event of events) {
      const before = this.chat.lastItemId();
      switch (event.t) {
        case 'text':
          await this.chat.sleep(140);
          this.chat.botText(event.html, event.plain);
          speech.push(event.plain ?? '');
          break;
        case 'card':
          await this.chat.info(event);
          break;
        case 'qr':
          await this.chat.card({ type: 'qr', title: event.title, code: event.code });
          if (event.after) {
            await this.chat.sleep(1400);
            await this.chat.info(event.after);
          }
          break;
        case 'doc':
          await this.scripts.docShow(event.id);
          break;
        case 'chips':
          this.chat.chips(
            event.opcje.map((option) => ({ label: option, go: () => this.agentSend(option, { chip: true }) })),
            true,
          );
          if (event.mow) {
            speech.push(event.mow);
          }
          break;
        case 'multi':
          this.chat.multi(event.opcje, (selected) => this.agentSend(selected.join(', '), { chip: true }), true);
          if (event.mow) {
            speech.push(event.mow);
          }
          break;
        case 'qrflow':
          flow = event;
          break;
        case 'koniec':
          this.farewell = this.ui.voicing();
          break;
        case 'confirm':
          await this.chat.confirmCard({
            icon: event.icon,
            title: event.title,
            source: event.source,
            rows: event.rows ?? [],
            note: event.note ?? '',
            body: event.body ?? '',
            label: event.label || 'Potwierdź',
            pojazd: event.pojazd ?? null,
            tl: event.tl,
            then: () => this.agentConfirm(event.id, true),
            onCancel: () => this.agentConfirm(event.id, false),
          });
          if (voice) {
            speech.push(event.mow || (event.title ? event.title + '. ' : '') + 'Sprawdź dane na karcie i potwierdź.');
          }
          break;
      }
      if (this.ui.voicing() && (event.t === 'qr' || event.t === 'doc' || event.t === 'confirm')) {
        this.chat.stageSince(before);
      }
    }
    if (flow) {
      const conversation = this.chat.writer();
      const pending = flow;
      if (voice && speech.length) {
        this.speak(speech.join(' '));
      }
      setTimeout(() => void this.runFlow(conversation, pending), voice ? 900 : 350);
      return;
    }
    if (voice && speech.length) {
      this.speak(speech.join(' '));
    } else if (this.ui.voicing()) {
      this.afterTurn();
    }
  }

  private async runFlow(conversation: Conversation, event: AgentQrFlowEvent): Promise<void> {
    if (this.ui.voicing()) {
      this.ui.voiceState.set('wait');
    }
    const result =
      event.mode === 'scan'
        ? await this.znak.scan({ kto: event.kto, doc: event.dok || 'dowod' })
        : await this.znak.receive({ cel: event.cel || 'tozsamosc' });
    this.voice.stopSpeaking();
    const response = await this.agentCall(conversation, { confirm: { id: event.id, ok: !!result.ok, wynik: result.wynik ?? null } }, conversation.voiceMode);
    if (response.error) {
      await this.chat.say(result.ok ? 'Dane zostały przekazane.' : 'Zamknięto skaner.');
    }
  }
}
