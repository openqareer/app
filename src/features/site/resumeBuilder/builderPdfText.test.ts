// B919: в браузере файл читался запасным движком, и наш же PDF терял компанию и должность.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { inspectPdfOffMainThread } from '../../workspace/pdfInspectorClient';
import { extractPdfResume, type ExtractedPdfResume } from '../../workspace/pdfResume';
import { builderPdfText } from './builderPdfText';

vi.mock('../../workspace/pdfResume', () => ({ extractPdfResume: vi.fn() }));

const extract = vi.mocked(extractPdfResume);
const read = (text: string) => ({ text }) as ExtractedPdfResume;
const file = new File(['%PDF-1.7 /Creator (OpenQareer)'], 'cv.pdf', { type: 'application/pdf' });
const foreign = new File(['%PDF-1.7 /Creator (Word)'], 'cv.pdf', { type: 'application/pdf' });

afterEach(() => {
  extract.mockReset();
});

describe('B919: текст PDF для конструктора', () => {
  it('чужой файл читается как раньше, один раз', async () => {
    extract.mockResolvedValue(read('Berufserfahrung'));

    await expect(builderPdfText(foreign)).resolves.toBe('Berufserfahrung');
    expect(extract).toHaveBeenCalledTimes(1);
  });

  it('свой нерусский файл перечитывается быстрым движком', async () => {
    extract
      .mockResolvedValueOnce(read('Berufserfahrung\nNordhafen GmbH\nHamburg'))
      .mockResolvedValueOnce(read('**Nordhafen GmbH** Hamburg'));

    await expect(builderPdfText(file)).resolves.toBe('**Nordhafen GmbH** Hamburg');
    expect(extract.mock.calls[1][1]?.inspect).toBe(inspectPdfOffMainThread);
  });

  it('русский файл читается как раньше, один раз', async () => {
    extract.mockResolvedValue(read('Опыт работы\nООО «Север»'));

    await expect(builderPdfText(file)).resolves.toBe('Опыт работы\nООО «Север»');
    expect(extract).toHaveBeenCalledTimes(1);
  });

  it('если быстрый движок не открыл файл, остаётся уже прочитанный текст', async () => {
    extract
      .mockResolvedValueOnce(read('Berufserfahrung'))
      .mockRejectedValueOnce(new Error('ocr_required'));

    await expect(builderPdfText(file)).resolves.toBe('Berufserfahrung');
  });
});
