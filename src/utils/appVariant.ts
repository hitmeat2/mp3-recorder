export type AppVariant = 'desktop' | 'mobile';

export function getAppVariant(): AppVariant {
  if (typeof window === 'undefined') return 'desktop';

  const globalVariant = (window as any).__APP_VARIANT__;
  if (globalVariant === 'mobile' || globalVariant === 'desktop') {
    return globalVariant;
  }

  const param = new URLSearchParams(window.location.search).get('variant');
  if (param === 'mobile') return 'mobile';

  return 'desktop';
}

export function isMobileVariant(): boolean {
  return getAppVariant() === 'mobile';
}
