/**
 * Anonymous Supabase Auth session for cloud Eva.
 *
 * An anonymous session gives the edge function a verifiable user id for
 * authentication and rate limiting without collecting an email or name.
 * Requires "Anonymous sign-ins" to be enabled in the Supabase project.
 */

import type { StorageAdapter } from '../storage/repository';

export type Session = { accessToken: string; refreshToken: string; expiresAt: number };

export const SESSION_KEY = 'evahealth.cloud-session';
const EXPIRY_MARGIN_MS = 60_000;

type Fetch = typeof fetch;

type AuthResponse = { access_token: string; refresh_token: string; expires_in: number };

function toSession(r: AuthResponse, now: number): Session {
  return { accessToken: r.access_token, refreshToken: r.refresh_token, expiresAt: now + r.expires_in * 1000 };
}

export class CloudSession {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly url: string,
    private readonly anonKey: string,
    private readonly fetchImpl: Fetch = fetch,
    private readonly now: () => number = Date.now
  ) {}

  private async request(path: string, body: unknown): Promise<AuthResponse> {
    const res = await this.fetchImpl(`${this.url}${path}`, {
      method: 'POST',
      headers: { apikey: this.anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Auth failed (${res.status})`);
    return (await res.json()) as AuthResponse;
  }

  private async load(): Promise<Session | null> {
    const raw = await this.storage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const s = JSON.parse(raw) as Session;
      return s.accessToken && s.refreshToken ? s : null;
    } catch {
      return null;
    }
  }

  private async save(s: Session) {
    await this.storage.setItem(SESSION_KEY, JSON.stringify(s));
  }

  /** Returns a valid access token, signing in anonymously or refreshing as needed. */
  async accessToken(): Promise<string> {
    const existing = await this.load();
    if (existing && existing.expiresAt - EXPIRY_MARGIN_MS > this.now()) return existing.accessToken;
    if (existing) {
      try {
        const refreshed = toSession(
          await this.request('/auth/v1/token?grant_type=refresh_token', { refresh_token: existing.refreshToken }),
          this.now()
        );
        await this.save(refreshed);
        return refreshed.accessToken;
      } catch {
        // Fall through to a fresh anonymous sign-in.
      }
    }
    const fresh = toSession(await this.request('/auth/v1/signup', {}), this.now());
    await this.save(fresh);
    return fresh.accessToken;
  }

  /** Forget the cloud identity on this device. */
  async signOut() {
    await this.storage.removeItem(SESSION_KEY);
  }
}
