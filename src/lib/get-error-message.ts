import { isAxiosError } from 'axios';
import en from '@/messages/en.json';
import vi from '@/messages/vi.json';

type ErrorMessages = typeof en.errors;

const ERROR_MESSAGES: Record<string, ErrorMessages> = { en: en.errors, vi: vi.errors };

function getCurrentLocale(): string {
  if (typeof window === 'undefined') return 'vi';
  const segment = window.location.pathname.split('/')[1];
  return segment === 'en' ? 'en' : 'vi';
}

export function getErrorCode(error: unknown): string | undefined {
  if (!isAxiosError<{ error_code?: unknown }>(error)) return undefined;
  const errorCode = error.response?.data?.error_code;
  return typeof errorCode === 'string' ? errorCode : undefined;
}

export function getErrorMessage(errorCode: string | undefined, fallback?: string): string {
  const locale = getCurrentLocale();
  const messages = ERROR_MESSAGES[locale] ?? ERROR_MESSAGES.en;
  const key = (errorCode ?? '').replace(/\./g, '_')
  return Object.hasOwn(messages, key)
    ? (messages as Record<string, string>)[key]
    : (fallback ?? messages.default);
}
