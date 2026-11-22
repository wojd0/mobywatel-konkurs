import { HttpClient } from '@angular/common/http';
import { DOCUMENT, DestroyRef, Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { I18n } from '../../../core/i18n/i18n';
import { ChatStore } from '../chat/chat-store';
import { DEFAULT_PLACEHOLDER, PhoneUi } from '../state/phone-ui';

interface Recording {
  recorder: MediaRecorder;
  stream: MediaStream;
  timer: ReturnType<typeof setInterval> | null;
  cancel: boolean;
}

interface Filler {
  buffer: AudioBuffer | null;
  language: string | null;
  source: AudioBufferSourceNode | null;
  end: Promise<void> | null;
}

interface AudioSessionNavigator extends Navigator {
  audioSession?: { type: string };
}

type AudioContextWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'];

@Service({ autoProvided: false })
export class VoiceIo {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18n);
  private readonly ui = inject(PhoneUi);
  private readonly chat = inject(ChatStore);
  private readonly window = this.document.defaultView as AudioContextWindow | null;
  private context: AudioContext | null = null;
  private recording: Recording | null = null;
  private source: AudioBufferSourceNode | null = null;
  private speaking = false;
  private speakToken: object | null = null;
  private readonly filler: Filler = { buffer: null, language: null, source: null, end: null };

  constructor() {
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason as { stack?: string; message?: string } | undefined;
      this.diagnose({ wynik: 'blad_js', err: String(reason?.stack || reason?.message || event.reason).slice(0, 400) });
    };
    const onError = (event: ErrorEvent) => {
      this.diagnose({ wynik: 'blad_js', err: String(event.message) + ' @' + event.filename + ':' + event.lineno });
    };
    this.window?.addEventListener('unhandledrejection', onRejection);
    this.window?.addEventListener('error', onError);
    inject(DestroyRef).onDestroy(() => {
      this.window?.removeEventListener('unhandledrejection', onRejection);
      this.window?.removeEventListener('error', onError);
      this.stopRecording(true);
      this.stopSpeaking();
      void this.context?.close();
    });
  }

  get isRecording(): boolean {
    return !!this.recording;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  get fillerEnd(): Promise<void> | null {
    return this.filler.end;
  }

  audioContext(): AudioContext | null {
    if (!this.context) {
      const Context = this.window?.AudioContext ?? this.window?.webkitAudioContext;
      if (Context) {
        this.context = new Context();
      }
    }
    if (this.context && this.context.state !== 'running') {
      try {
        void this.context.resume();
      } catch {}
    }
    return this.context;
  }

  stopSpeaking(): void {
    this.speaking = false;
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
      } catch {}
      this.source = null;
    }
    try {
      this.window?.speechSynthesis.cancel();
    } catch {}
    this.ui.speaking.set(false);
  }

  async speak(input: string): Promise<boolean> {
    this.stopSpeaking();
    const text = input.trim();
    if (!text) {
      return true;
    }
    this.stopRecording(true);
    this.session('playback');
    const context = this.audioContext();
    const first = /^.{12,}?[.!?](\s|$)/.exec(text);
    const parts = first && first[0].length < text.length ? [first[0].trim(), text.slice(first[0].length).trim()] : [text];
    const token = {};
    this.speakToken = token;
    try {
      if (!context) {
        throw new Error('audio');
      }
      const buffers = parts.map((part) => this.fetchSpeech(part));
      buffers.forEach((buffer) => buffer.catch(() => undefined));
      if (this.filler.end) {
        await this.filler.end;
      }
      if (this.speakToken !== token) {
        return false;
      }
      this.markSpeaking();
      for (const pending of buffers) {
        const data = await pending;
        if (this.speakToken !== token || !this.speaking) {
          return false;
        }
        const buffer = await context.decodeAudioData(data);
        if (context.state !== 'running') {
          try {
            await context.resume();
          } catch {}
        }
        if (this.speakToken !== token || !this.speaking) {
          return false;
        }
        await new Promise<void>((resolve) => {
          const source = context.createBufferSource();
          source.buffer = buffer;
          source.connect(context.destination);
          this.source = source;
          source.onended = () => {
            if (this.source === source) {
              this.source = null;
            }
            resolve();
          };
          source.start();
        });
        if (this.speakToken !== token || !this.speaking) {
          return false;
        }
      }
      this.speakDone();
      return true;
    } catch {
      return this.speakToken === token ? this.fallbackSpeak(text) : false;
    }
  }

  async prepareFiller(): Promise<void> {
    const language = this.i18n.language;
    const context = this.audioContext();
    if (!context || (this.filler.buffer && this.filler.language === language)) {
      return;
    }
    try {
      const data = await this.fetchSpeech(this.fillerText());
      this.filler.buffer = this.trim(context, await context.decodeAudioData(data));
      this.filler.language = language;
    } catch {}
  }

  playFiller(): void {
    const context = this.audioContext();
    if (!this.ui.voicing() || !context || !this.filler.buffer || this.speaking || this.recording || this.filler.source) {
      return;
    }
    this.session('playback');
    const source = context.createBufferSource();
    source.buffer = this.filler.buffer;
    source.connect(context.destination);
    this.filler.source = source;
    this.filler.end = new Promise((resolve) => {
      source.onended = () => {
        this.filler.source = null;
        this.filler.end = null;
        resolve();
      };
    });
    source.start();
  }

  stopFiller(): void {
    if (this.filler.source) {
      try {
        this.filler.source.stop();
      } catch {}
    }
  }

  stopRecording(cancel = false): void {
    if (this.recording && this.recording.recorder.state !== 'inactive') {
      this.recording.cancel = cancel;
      this.recording.recorder.stop();
    }
  }

  record(): Promise<string | null> {
    if (this.recording) {
      return Promise.resolve(null);
    }
    return this.startRecording();
  }

  diagnose(data: Record<string, unknown>): void {
    try {
      const body = { ua: this.window?.navigator.userAgent.slice(0, 160), lang: this.i18n.language, voice: this.ui.voicing(), ...data };
      this.http.post('/api/glos', body, { keepalive: true }).subscribe({ error: () => undefined });
    } catch {}
  }

  private async startRecording(): Promise<string | null> {
    this.stopSpeaking();
    this.stopFiller();
    this.session('play-and-record');
    const context = this.audioContext();
    let stream: MediaStream;
    try {
      stream = await this.window!.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (error) {
      this.diagnose({ wynik: 'brak_mikrofonu', err: String((error as { name?: string })?.name || error) });
      this.session('playback');
      if (this.ui.voicing()) {
        this.ui.voiceState.set('idle');
        this.ui.voiceHeard.set('Brak dostępu do mikrofonu. Zezwól na mikrofon w ustawieniach przeglądarki.');
      } else {
        await this.chat.say('Nie mam dostępu do mikrofonu. Zezwól na mikrofon w ustawieniach przeglądarki.');
      }
      return null;
    }
    const mime = this.pickMime();
    this.diagnose({ wynik: 'mikrofon_ok', ctx: context?.state, mime, as: (this.window?.navigator as AudioSessionNavigator | undefined)?.audioSession?.type });
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    const analyser = context ? context.createAnalyser() : null;
    let input: MediaStreamAudioSourceNode | null = null;
    if (analyser && context) {
      analyser.fftSize = 1024;
      input = context.createMediaStreamSource(stream);
      input.connect(analyser);
    }
    const samples = new Float32Array(1024);
    let floor = 0.01;
    let spoke = false;
    let lastVoice = Date.now();
    let voiced = 0;
    let maxRms = 0;
    const contextState = context?.state;
    const started = Date.now();
    const recording: Recording = { recorder, stream, timer: null, cancel: false };
    this.recording = recording;
    this.ui.listening.set(true);
    this.ui.placeholder.set('Słucham…');
    if (this.ui.voicing()) {
      this.ui.voiceState.set('listen');
    }
    const level = (value: number) => this.ui.level.set(value);
    recorder.ondataavailable = (event) => {
      if (event.data?.size) {
        chunks.push(event.data);
      }
    };
    const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));
    recorder.start(250);
    recording.timer = setInterval(() => {
      if (!analyser || !context) {
        return;
      }
      if (context.state !== 'running') {
        try {
          void context.resume();
        } catch {}
      }
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        sum += sample * sample;
      }
      const rms = Math.sqrt(sum / samples.length);
      if (rms > maxRms) {
        maxRms = rms;
      }
      floor = Math.min(rms, floor * 1.02);
      const threshold = Math.max(0.012, floor * 2.5);
      level(+Math.min(1, rms / 0.12).toFixed(2));
      if (rms > threshold) {
        if (++voiced >= 2) {
          spoke = true;
        }
        lastVoice = Date.now();
      } else {
        voiced = 0;
      }
      const elapsed = Date.now() - started;
      if ((spoke && Date.now() - lastVoice > 1000) || (!spoke && elapsed > (this.ui.voicing() ? 9000 : 7000)) || elapsed > 30000) {
        this.stopRecording();
      }
    }, 80);
    await stopped;
    if (recording.timer) {
      clearInterval(recording.timer);
    }
    stream.getTracks().forEach((track) => track.stop());
    try {
      input?.disconnect();
    } catch {}
    this.session('playback');
    const cancel = recording.cancel;
    this.recording = null;
    this.ui.listening.set(false);
    level(0);
    this.ui.placeholder.set(DEFAULT_PLACEHOLDER);
    if (cancel) {
      return null;
    }
    const duration = Date.now() - started;
    const dead = !!analyser && maxRms < 1e-5;
    const diagnostics = {
      mime: recorder.mimeType || mime,
      ms: duration,
      bajty: chunks.reduce((total, chunk) => total + chunk.size, 0),
      maxRms: +maxRms.toFixed(4),
      spoke,
      ctx: contextState + '/' + context?.state,
    };
    if (!spoke && analyser && !dead) {
      this.diagnose({ wynik: 'cisza', ...diagnostics });
      if (this.ui.voicing()) {
        this.ui.voiceState.set('idle');
        this.ui.voiceHeard.set('Nic nie usłyszałam. Dotknij mikrofonu i powiedz, w czym pomóc.');
      } else {
        await this.chat.say('Nic nie usłyszałam. Dotknij mikrofonu i powiedz, w czym pomóc.');
      }
      return null;
    }
    if (this.ui.voicing()) {
      this.ui.voiceState.set('stt');
    } else {
      this.ui.placeholder.set('Rozpoznaję…');
      this.ui.busy.set(true);
    }
    const blob = new Blob(chunks, { type: (recorder.mimeType || mime || 'audio/webm').split(';')[0] });
    let text = '';
    try {
      const response = await firstValueFrom(
        this.http.post<{ text?: string }>('/api/stt', blob, {
          params: { lang: this.i18n.language },
          headers: { 'Content-Type': blob.type, 'X-Glos': JSON.stringify({ dead, ...diagnostics }).slice(0, 600) },
        }),
      );
      text = (response.text ?? '').trim();
    } catch {}
    this.ui.busy.set(false);
    this.ui.placeholder.set(DEFAULT_PLACEHOLDER);
    if (!text) {
      if (this.ui.voicing()) {
        this.ui.voiceState.set('idle');
        this.ui.voiceHeard.set('Nie udało się rozpoznać. Spróbuj jeszcze raz.');
      } else {
        await this.chat.say('Nie udało mi się rozpoznać nagrania. Spróbuj jeszcze raz albo napisz.');
      }
      return null;
    }
    if (this.ui.voicing()) {
      this.ui.voiceHeard.set('„' + text + '”');
    }
    return text;
  }

  private markSpeaking(): void {
    this.speaking = true;
    this.ui.speaking.set(true);
    if (this.ui.voicing()) {
      this.ui.voiceState.set('speak');
    }
  }

  private speakDone(): void {
    this.speaking = false;
    this.ui.speaking.set(false);
  }

  private fallbackSpeak(text: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const synthesis = this.window!.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(text);
        const language = this.i18n.language;
        utterance.lang = language === 'pl' ? 'pl-PL' : language;
        const voice = synthesis.getVoices().find((candidate) => candidate.lang.toLowerCase().startsWith(language));
        if (voice) {
          utterance.voice = voice;
        }
        utterance.onend = () => {
          if (this.speaking) {
            this.speakDone();
            resolve(true);
          } else {
            resolve(false);
          }
        };
        this.markSpeaking();
        synthesis.speak(utterance);
      } catch {
        this.speakDone();
        resolve(true);
      }
    });
  }

  private fetchSpeech(text: string): Promise<ArrayBuffer> {
    return firstValueFrom(this.http.post('/api/tts', { text, lang: this.i18n.language }, { responseType: 'arraybuffer' }));
  }

  private fillerText(): string {
    const text = this.i18n.t('Już sprawdzam.');
    return this.i18n.language !== 'pl' && text === 'Już sprawdzam.' ? this.i18n.t('Sprawdzam…') : text;
  }

  private trim(context: AudioContext, buffer: AudioBuffer): AudioBuffer {
    const data = buffer.getChannelData(0);
    let end = data.length - 1;
    while (end > 0 && Math.abs(data[end]) < 0.02) {
      end--;
    }
    const length = Math.min(data.length, end + Math.round(buffer.sampleRate * 0.12));
    if (length >= data.length - buffer.sampleRate * 0.05) {
      return buffer;
    }
    const trimmed = context.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      trimmed.copyToChannel(buffer.getChannelData(channel).subarray(0, length), channel);
    }
    return trimmed;
  }

  private session(type: string): void {
    try {
      const navigator = this.window?.navigator as AudioSessionNavigator | undefined;
      if (navigator?.audioSession) {
        navigator.audioSession.type = type;
      }
    } catch {}
  }

  private pickMime(): string {
    const Recorder = this.window?.MediaRecorder;
    return Recorder ? (MIME_TYPES.find((type) => Recorder.isTypeSupported?.(type)) ?? '') : '';
  }
}
