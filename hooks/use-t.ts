'use client';

import { useCallback } from 'react';
import { translate } from '@/lib/i18n';
import { useVaultStore } from '@/store/use-vault-store';

export function useT() {
  const locale = useVaultStore((s) => s.locale);
  const t = useCallback((key: string) => translate(locale, key), [locale]);
  return { t, locale };
}
