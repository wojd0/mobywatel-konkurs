import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BeatResponse, TransferPayload, ZnakOwner, ZnakRow } from './znak.model';

export interface BeatRequest {
  dev: string;
  token: number;
  kind: 'telefon' | 'web';
  kto: string;
  cel: string;
  zakres: readonly ZnakRow[];
}

export interface TransferRequest {
  to: string;
  from: string;
  ok: boolean;
  dane?: TransferPayload;
}

@Service()
export class ZnakApi {
  private readonly http = inject(HttpClient);

  beat(request: BeatRequest): Promise<BeatResponse> {
    return firstValueFrom(this.http.post<BeatResponse>('/api/znak/beat', request));
  }

  owner(token: number, dev: string): Promise<ZnakOwner> {
    return firstValueFrom(
      this.http.get<ZnakOwner>('/api/znak/kto', { params: { t: token, dev }, cache: 'no-store' }),
    );
  }

  transfer(request: TransferRequest): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/znak/przekaz', request));
  }
}
