/** Texto para los fallos de pedir o escribir un código, en el idioma de la página. */
export function emailCodeError(error: any, t: (key: string) => string, fallback: string): string {
  const status = error?.response?.status;
  if (status === 400) return t('mobile.emailCode.wrong');
  if (status === 429) return t('mobile.emailCode.wait');
  if (status === 503) return t('mobile.emailCode.unavailable');
  return t(fallback);
}
