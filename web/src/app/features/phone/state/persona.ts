import { DOCUMENT, Service, inject } from '@angular/core';
import { readStorage, writeStorage } from '../../../core/browser/storage';
import { DEFAULT_PERSON, PERSONS, isPersonId } from '../data/persons';
import { DocumentId, Person, PersonId, WalletDocument } from '../models/person.model';

const STORAGE_KEY = 'mobOsoba';

@Service({ autoProvided: false })
export class Persona {
  private readonly document = inject(DOCUMENT);
  private readonly storage = () => this.document.defaultView?.localStorage;

  readonly all: readonly Person[] = Object.values(PERSONS);
  readonly person: Person = PERSONS[this.resolveId()];
  readonly docs: readonly WalletDocument[] = this.person.docs;

  constructor() {
    this.document.documentElement.style.setProperty('--foto', `url(assets/foto-${this.person.id}.jpg)`);
  }

  byGender(female: string, male: string): string {
    return this.person.plec === 'K' ? female : male;
  }

  doc(id: DocumentId | string): WalletDocument {
    return this.docs.find((doc) => doc.id === id) ?? this.docs[0];
  }

  switchTo(id: PersonId): void {
    if (!isPersonId(id) || id === this.person.id) {
      return;
    }
    writeStorage(this.storage, STORAGE_KEY, id);
    const url = new URL(this.document.location.href);
    url.searchParams.set('osoba', id);
    this.document.location.replace(url.toString());
  }

  private resolveId(): PersonId {
    const fromQuery = new URLSearchParams(this.document.location.search).get('osoba');
    if (isPersonId(fromQuery)) {
      writeStorage(this.storage, STORAGE_KEY, fromQuery);
      return fromQuery;
    }
    const stored = readStorage(this.storage, STORAGE_KEY);
    return isPersonId(stored) ? stored : DEFAULT_PERSON;
  }
}
