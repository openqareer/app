import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ContactItem, LetterItem, OpenVacancy } from './ManualSendStep';

describe('«Открыть вакансию» у отклика, который кандидат отправляет сам', () => {
  it('ведёт только на https', () => {
    expect(renderToStaticMarkup(<OpenVacancy url="https://example.com/1" />)).toContain(
      'href="https://example.com/1"',
    );
    for (const url of [
      'http://example.com/1',
      'javascript:alert(1)',
      'https://a:b@example.com',
      '',
      null,
    ]) {
      expect(renderToStaticMarkup(<OpenVacancy url={url} />)).toBe('');
    }
  });
});

describe('Письмо отклика, который кандидат отправляет сам', () => {
  it('с опровергнутыми фактами не копируется, а ведёт к письму', () => {
    const html = renderToStaticMarkup(
      <LetterItem text="CSAT 68%" stale pending={false} onLetter={() => undefined} />,
    );
    expect(html).not.toContain('CSAT 68%');
    expect(html).toContain('Факты профиля изменились');
    expect(html).toContain('К письму');
  });
});

describe('Адрес или контакт отклика (B787-4)', () => {
  const base = { url: 'https://t.me/jobs/1', origin: 'text' as const };

  it('почта: адрес для копирования и письмо с темой', () => {
    const html = renderToStaticMarkup(
      <ContactItem
        destination={{
          ...base,
          channel: 'email',
          formUrl: 'mailto:hr@acme.example',
          email: 'hr@acme.example',
        }}
        title="Директор проектов"
      />,
    );
    expect(html).toContain('hr@acme.example');
    expect(html).toContain(
      `href="mailto:hr@acme.example?subject=${encodeURIComponent('Директор проектов')}"`,
    );
  });

  it('Telegram: ссылка на контакт из текста вакансии', () => {
    const html = renderToStaticMarkup(
      <ContactItem
        destination={{ ...base, channel: 'telegram', formUrl: 'https://t.me/hr_anna' }}
        title="Директор"
      />,
    );
    expect(html).toContain('href="https://t.me/hr_anna"');
    expect(html).toContain('@hr_anna');
  });

  it('чужой адрес и пост без отдельного контакта ссылкой не становятся', () => {
    for (const destination of [
      { ...base, channel: 'telegram' as const, formUrl: 'https://evil.example/hr' },
      { ...base, channel: 'telegram' as const, formUrl: base.url, origin: 'url' as const },
      { ...base, channel: 'site' as const, formUrl: 'https://a.example/' },
    ]) {
      const html = renderToStaticMarkup(<ContactItem destination={destination} title="t" />);
      expect(html).toBe('');
    }
  });
});
