import { EmailCodesService } from './email-codes.service';
import { passwordChangedMail, renderMail, resetCodeMail } from './mail-templates';
import { MailService } from './mail.service';
import { VerifiedEmailGuard } from './verified-email.guard';

function fakeRedis() {
  const data = new Map<string, string>();
  const client = {
    set: async (k: string, v: string, _ex: string, _ttl: number, nx?: string) => {
      if (nx && data.has(k)) return null;
      data.set(k, v);
      return 'OK';
    },
    get: async (k: string) => data.get(k) ?? null,
    incr: async (k: string) => {
      const n = Number(data.get(k) ?? 0) + 1;
      data.set(k, String(n));
      return n;
    },
    del: async (k: string) => (data.delete(k) ? 1 : 0),
  };
  return { data, service: new EmailCodesService({ getClient: () => client, del: client.del } as any) };
}

const mail = (values: Record<string, unknown>) => new MailService({ get: (k: string) => values[k] } as any);

describe('códigos por correo', () => {
  it('sirve una vez, y solo a su cuenta y para lo suyo', async () => {
    const { service, data } = fakeRedis();
    const code = await service.issue('reset', 'ana');
    expect(code).toMatch(/^\d{6}$/);
    expect([...data.values()]).not.toContain(code);
    expect(await service.consume('reset', 'luis', code)).toBe(false);
    expect(await service.consume('verify', 'ana', code)).toBe(false);
    expect(await service.consume('reset', 'ana', code)).toBe(true);
    expect(await service.consume('reset', 'ana', code)).toBe(false);
  });

  it('a los 5 fallos deja de valer aunque luego se acierte', async () => {
    const { service } = fakeRedis();
    const code = await service.issue('reset', 'ana');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) expect(await service.consume('reset', 'ana', wrong)).toBe(false);
    expect(await service.consume('reset', 'ana', code)).toBe(false);
  });

  it('hay que esperar para pedir otro, y no más de 5 por hora', async () => {
    const { service } = fakeRedis();
    await service.issue('verify', 'ana');
    await expect(service.issue('verify', 'ana')).rejects.toMatchObject({ status: 429 });
    for (let i = 0; i < 4; i++) {
      await service.release('verify', 'ana');
      await service.issue('verify', 'ana');
    }
    await service.release('verify', 'ana');
    await expect(service.issue('verify', 'ana')).rejects.toMatchObject({ status: 429 });
  });
});

describe('correo', () => {
  it('el código sale en el asunto, el texto y el HTML, en los dos idiomas', () => {
    for (const lang of ['es', 'pt'] as const) {
      const content = resetCodeMail('012345', 15, lang);
      const { text, html } = renderMail(content);
      for (const part of [content.subject, text, html]) expect(part).toContain('012345');
      expect(renderMail(passwordChangedMail(lang)).html).not.toContain('undefined');
    }
  });

  it('sin SMTP: en desarrollo se ofrece y en producción no', async () => {
    expect(mail({}).available).toBe(true);
    const production = mail({ 'app.nodeEnv': 'production' });
    expect(production.available).toBe(false);
    await expect(production.send('a@b.c', passwordChangedMail('es'))).rejects.toThrow();
  });

  it('solo exige confirmar el correo si se pueden enviar', () => {
    const context = (emailVerified: boolean) => ({ switchToHttp: () => ({ getRequest: () => ({ user: { emailVerified } }) }) }) as any;
    expect(new VerifiedEmailGuard(mail({})).canActivate(context(false))).toBe(true);
    const guard = new VerifiedEmailGuard(mail({ 'mail.host': 'smtp.example.test' }));
    expect(() => guard.canActivate(context(false))).toThrow();
    expect(guard.canActivate(context(true))).toBe(true);
  });
});
