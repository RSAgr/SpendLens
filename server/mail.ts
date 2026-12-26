type Config = Record<string, string | undefined>;

export function reportMailer(env: Config, send: typeof fetch) {
  const key = env.BREVO_API_KEY?.trim();
  const from = env.BREVO_FROM?.trim();
  if (key || from) {
    if (!key || !from || !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(from)) return;
  } else if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return;

  // Use one provider per request. A timeout can happen after acceptance.
  return async (email: string, link: string) => {
    const subject = 'Your SpendLens report';
    const text =
      'View your cost estimate at ' + link + '\nAnyone with this link can view the model and usage figures.';
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (key) headers.set('api-key', key);
    else headers.set('Authorization', 'Bearer ' + env.RESEND_API_KEY);
    const body = key
      ? { sender: { name: 'SpendLens', email: from }, to: [{ email }], subject, textContent: text }
      : { from: env.EMAIL_FROM, to: [email], subject, text };
    try {
      const response = await send(
        key ? 'https://api.brevo.com/v3/smtp/email' : 'https://api.resend.com/emails',
        {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(10000),
          headers,
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        console.warn('Report email rejected', key ? 'Brevo' : 'Resend', response.status);
        return false;
      }
      const receipt = await response.json();
      const id = key ? receipt?.messageId : receipt?.id;
      return typeof id === 'string' && id.trim().length > 0;
    } catch {
      return false;
    }
  };
}
