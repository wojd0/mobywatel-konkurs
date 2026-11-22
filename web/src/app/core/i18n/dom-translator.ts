import { Dictionary, fillTemplate, isTranslatable, toTemplate } from './i18n-text';

const ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
const SKIPPED = 'SCRIPT,STYLE,TEXTAREA,INPUT,SVG,svg,CODE';
const ATTRIBUTE_SELECTOR = ATTRIBUTES.map((name) => '[' + name + ']').join(',');

export interface DomTranslatorHost {
  dictionary(): Dictionary;
  requestMissing(texts: string[]): Promise<boolean>;
}

export class DomTranslator {
  private readonly textApplied = new WeakMap<Node, string>();
  private readonly htmlApplied = new WeakMap<Element, string | null>();
  private readonly attributeApplied = new WeakMap<Element, Map<string, string>>();
  private readonly queue = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private observer: MutationObserver | null = null;

  constructor(
    private readonly document: Document,
    private readonly host: DomTranslatorHost,
  ) {}

  start(): void {
    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => this.walk(node));
        } else if (mutation.type === 'characterData') {
          if (!this.skipText(mutation.target.parentElement)) {
            this.translateTextNode(mutation.target);
          }
        } else if (mutation.type === 'attributes' && mutation.attributeName) {
          const target = mutation.target as Element;
          if (!this.skipAttributes(target)) {
            this.translateAttribute(target, mutation.attributeName);
          }
        }
      }
      this.schedule(250);
    });
    this.observer.observe(this.document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES,
    });
    if (this.document.body) {
      this.walk(this.document.body);
    }
  }

  stop(): void {
    this.observer?.disconnect();
    this.observer = null;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private skipText(element: Element | null): boolean {
    return !element || !!element.closest('[data-t="0"],[data-h],' + SKIPPED);
  }

  private skipAttributes(element: Element | null): boolean {
    return !element || !!element.closest('[data-t="0"],SCRIPT,STYLE');
  }

  private lookup(text: string): string | null {
    const [template, numbers] = toTemplate(text);
    const translation = this.host.dictionary()[template];
    if (translation) {
      return fillTemplate(translation, numbers);
    }
    this.queue.add(template);
    return null;
  }

  private translateHtml(element: Element): void {
    if (element.closest('[data-t="0"]')) {
      return;
    }
    const value = element.innerHTML.trim();
    if (!value || this.htmlApplied.get(element) === value) {
      return;
    }
    const translation = this.lookup(value);
    if (translation) {
      element.innerHTML = translation;
      this.htmlApplied.set(element, element.innerHTML.trim());
    } else {
      this.htmlApplied.set(element, null);
    }
  }

  private translateTextNode(node: Node): void {
    const value = node.nodeValue;
    if (!value || !value.trim() || this.textApplied.get(node) === value) {
      return;
    }
    const source = value.trim();
    if (!isTranslatable(source)) {
      return;
    }
    const translation = this.lookup(source);
    if (translation) {
      const next = value.replace(source, translation);
      this.textApplied.set(node, next);
      if (next !== value) {
        node.nodeValue = next;
      }
    }
  }

  private translateAttribute(element: Element, name: string): void {
    const value = element.getAttribute(name);
    if (!value) {
      return;
    }
    const applied = this.attributeApplied.get(element);
    if (applied?.get(name) === value) {
      return;
    }
    const source = value.trim();
    if (!isTranslatable(source)) {
      return;
    }
    const translation = this.lookup(source);
    if (translation) {
      const map = applied ?? new Map<string, string>();
      map.set(name, translation);
      this.attributeApplied.set(element, map);
      element.setAttribute(name, translation);
    }
  }

  private translateAttributes(element: Element): void {
    for (const name of ATTRIBUTES) {
      if (element.hasAttribute(name)) {
        this.translateAttribute(element, name);
      }
    }
  }

  private walk(root: Node | null): void {
    if (!root) {
      return;
    }
    if (root.nodeType === Node.TEXT_NODE) {
      if (!this.skipText(root.parentElement)) {
        this.translateTextNode(root);
      }
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE) {
      return;
    }
    const element = root as Element;
    if (element.matches('[data-h]')) {
      this.translateHtml(element);
      return;
    }
    if (this.skipText(element)) {
      if (!this.skipAttributes(element)) {
        this.translateAttributes(element);
      }
      return;
    }
    if (!this.skipAttributes(element)) {
      this.translateAttributes(element);
    }
    const walker = this.document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const child = node as Element;
          if (child.matches('[data-h]')) {
            this.translateHtml(child);
            return NodeFilter.FILTER_REJECT;
          }
          return child.matches('[data-t="0"],' + SKIPPED) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let node = walker.nextNode();
    while (node) {
      this.translateTextNode(node);
      node = walker.nextNode();
    }
    element.querySelectorAll(ATTRIBUTE_SELECTOR).forEach((child) => {
      if (!this.skipAttributes(child)) {
        this.translateAttributes(child);
      }
    });
    this.schedule(250);
  }

  private schedule(delay: number): void {
    if (this.queue.size && !this.timer) {
      this.timer = setTimeout(() => this.flush(), delay);
    }
  }

  private async flush(): Promise<void> {
    this.timer = null;
    const texts = [...this.queue].slice(0, 120);
    texts.forEach((text) => this.queue.delete(text));
    if (!texts.length) {
      return;
    }
    try {
      const added = await this.host.requestMissing(texts);
      if (added && this.document.body) {
        this.walk(this.document.body);
      }
    } catch {
      return;
    } finally {
      this.schedule(400);
    }
  }
}
