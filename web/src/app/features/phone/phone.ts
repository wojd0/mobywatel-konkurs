import { Component, DOCUMENT, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { Clock } from '../../core/time/clock';
import { AgentApi } from './assistant/agent-api';
import { Assistant } from './assistant/assistant';
import { VoiceIo } from './assistant/voice-io';
import { ChatStore } from './chat/chat-store';
import { ChatPanel } from './components/chat-panel/chat-panel';
import { Composer } from './components/composer/composer';
import { DocumentDetail } from './components/document-detail/document-detail';
import { DocumentStack } from './components/document-stack/document-stack';
import { DocumentVariants } from './components/document-variants/document-variants';
import { FaceId } from './components/face-id/face-id';
import { HistoryMenu } from './components/history-menu/history-menu';
import { LayoutMenu } from './components/layout-menu/layout-menu';
import { Reminders } from './components/reminders/reminders';
import { TodoSheet } from './components/todo-sheet/todo-sheet';
import { TopBar } from './components/top-bar/top-bar';
import { VoicePanel } from './components/voice-panel/voice-panel';
import { ZnakReceive } from './components/znak-receive/znak-receive';
import { ZnakScanner } from './components/znak-scanner/znak-scanner';
import { PersonId } from './models/person.model';
import { ScriptScenarios } from './scenarios/script-scenarios';
import { BloodDonorStore } from './state/blood-donor-store';
import { Persona } from './state/persona';
import { PhoneMeasure, computeGeometry } from './state/phone-geometry';
import { PhoneUi } from './state/phone-ui';
import { ZnakTransfer } from './znak/znak-transfer';

@Component({
  selector: 'app-phone',
  imports: [
    ChatPanel,
    Composer,
    DocumentDetail,
    DocumentStack,
    DocumentVariants,
    FaceId,
    HistoryMenu,
    LayoutMenu,
    Reminders,
    TodoSheet,
    TopBar,
    VoicePanel,
    ZnakReceive,
    ZnakScanner,
  ],
  templateUrl: './phone.html',
  styleUrl: './phone.css',
  encapsulation: ViewEncapsulation.None,
  providers: [PhoneUi, Persona, BloodDonorStore, ChatStore, ZnakTransfer, ScriptScenarios, VoiceIo, AgentApi, Assistant],
  host: {
    '(document:keydown)': 'keydown($event)',
    '(document:visibilitychange)': 'visibilityChanged()',
  },
})
export class Phone {
  private readonly document = inject(DOCUMENT);
  protected readonly ui = inject(PhoneUi);
  protected readonly clock = inject(Clock);
  protected readonly assistant = inject(Assistant);
  protected readonly persona = inject(Persona);
  protected readonly donor = inject(BloodDonorStore);
  private readonly znak = inject(ZnakTransfer);
  private readonly app = viewChild.required<ElementRef<HTMLElement>>('app');
  private readonly status = viewChild.required<ElementRef<HTMLElement>>('status');
  private readonly composer = viewChild.required(Composer, { read: ElementRef });
  private readonly reminders = viewChild.required(Reminders, { read: ElementRef });
  private readonly measure = signal<PhoneMeasure | null>(null);

  protected readonly geometry = computed(() => {
    const measure = this.measure();
    return measure ? computeGeometry(measure, this.ui.chatting(), this.ui.variant(), this.persona.docs.length) : null;
  });
  protected readonly framed = computed(() => this.measure()?.framed ?? true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const update = () => this.updateMeasure();
      const observer = new ResizeObserver(update);
      observer.observe(this.app().nativeElement);
      observer.observe(this.composer().nativeElement);
      observer.observe(this.reminders().nativeElement);
      const view = this.document.defaultView;
      view?.addEventListener('resize', update);
      void this.document.fonts?.ready.then(update);
      update();
      destroyRef.onDestroy(() => {
        observer.disconnect();
        view?.removeEventListener('resize', update);
      });
    });
  }

  protected keepScroll(): void {
    const app = this.app().nativeElement;
    if (app.scrollTop || app.scrollLeft) {
      app.scrollTop = 0;
      app.scrollLeft = 0;
    }
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    if (this.ui.todoOpen()) {
      this.assistant.closeTodo();
    }
    if (this.ui.historyOpen()) {
      this.assistant.closeHistory();
    } else {
      this.ui.detailOpen.set(false);
      this.ui.hdkView.set('main');
      this.assistant.exitChat();
    }
    if (this.znak.scannerOpen()) {
      this.znak.finishScan({ ok: false });
    } else if (this.znak.receiveOpen()) {
      this.znak.finishReceive({ ok: false });
    }
  }

  protected switchPerson(id: PersonId): void {
    this.persona.switchTo(id);
  }

  protected openHdk(): void {
    if (this.donor.hasProfile) {
      this.assistant.exitChat();
      this.ui.openDetail('hdk');
    }
  }

  protected askBlood(): void {
    this.ui.detailOpen.set(false);
    this.assistant.startTopic(this.persona.person.ask.hdk || 'Jak zostać dawcą krwi?');
  }

  protected visibilityChanged(): void {
    if (this.document.visibilityState === 'hidden') {
      this.ui.dataHidden.set(true);
    }
  }

  private updateMeasure(): void {
    const app = this.app().nativeElement;
    const view = this.document.defaultView;
    const framed = view?.getComputedStyle(this.status().nativeElement).display !== 'none';
    const safeTop = parseFloat(view?.getComputedStyle(this.document.documentElement).getPropertyValue('--sat') ?? '') || 0;
    const next: PhoneMeasure = {
      height: app.clientHeight,
      width: app.clientWidth,
      framed,
      safeTop,
      composer: (this.composer().nativeElement as HTMLElement).offsetHeight,
      reminders: (this.reminders().nativeElement as HTMLElement).offsetHeight,
    };
    const current = this.measure();
    if (
      !current ||
      current.height !== next.height ||
      current.width !== next.width ||
      current.framed !== next.framed ||
      current.safeTop !== next.safeTop ||
      current.composer !== next.composer ||
      current.reminders !== next.reminders
    ) {
      this.measure.set(next);
    }
  }
}
