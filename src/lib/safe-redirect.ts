/** Dozvoljava samo interne putanje ("/panel"), da `?next=` ne može da vodi na drugi sajt. */
export function safeRedirectPath(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
