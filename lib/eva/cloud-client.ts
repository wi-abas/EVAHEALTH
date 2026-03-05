import { CloudSession } from '../cloud/session';
import { cloudConfigured, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseEndpoint, userHeaders } from '../supabase';
import type { StorageAdapter } from '../storage/repository';
import type { CloudClient } from './eva';

const TIMEOUT_MS = 45_000;

export class CloudError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

/** Creates the cloud client, or undefined when no backend is configured. */
export function createCloudClient(storage: StorageAdapter): CloudClient | undefined {
  if (!cloudConfigured) return undefined;
  const session = new CloudSession(storage, SUPABASE_URL, SUPABASE_ANON_KEY);

  return async ({ question, context, history, isMinor }) => {
    const token = await session.accessToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(supabaseEndpoint('/functions/v1/eva-chat'), {
        method: 'POST',
        headers: userHeaders(token),
        body: JSON.stringify({ question, context, history, isMinor }),
        signal: controller.signal,
      });
      if (!res.ok) throw new CloudError(`Eva cloud error (${res.status})`, res.status);
      const body = (await res.json()) as { reply?: unknown };
      if (typeof body.reply !== 'string' || !body.reply.trim()) throw new CloudError('Empty reply');
      return body.reply;
    } finally {
      clearTimeout(timer);
    }
  };
}

export function forgetCloudIdentity(storage: StorageAdapter) {
  return new CloudSession(storage, SUPABASE_URL, SUPABASE_ANON_KEY).signOut();
}
