import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AgentRequest, AgentResponse } from '../models/agent.model';

export type AgentResult = { ok: true; response: AgentResponse } | { ok: false; error: string };

@Service()
export class AgentApi {
  private readonly http = inject(HttpClient);

  async send(request: AgentRequest): Promise<AgentResult> {
    try {
      const response = await firstValueFrom(this.http.post<AgentResponse>('/api/agent', request));
      return { ok: true, response };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status) {
        const body = error.error as { error?: string } | null;
        return { ok: false, error: body?.error || 'HTTP ' + error.status };
      }
      return { ok: false, error: String(error) };
    }
  }
}
