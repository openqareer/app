import { describe, expect, it } from 'vitest';
import { mandatedLabel } from './atsMandatedLabel';

describe('B1012: какие обязательные галочки поручено ставить', () => {
  it.each([
    ['I agree to the terms and conditions & privacy policy This field is required.', 'terms'],
    ['I agree with the terms and conditions', 'terms'],
    ['I have read and accept the privacy policy *', 'terms'],
    ['Я принимаю условия использования сайта', 'terms'],
    ['Я ознакомлен с правилами отбора и согласен с ними', 'terms'],
    ['(Required) Allow us to process your personal information.', 'processing'],
    ['By checking this box, I agree to allow Acme to store and process my data for the purpose of considering my application for employment.', 'processing'],
    ['I agree to the processing of my personal data for recruitment purposes as described in the Privacy Notice', 'terms'],
    ['I certify that all information I will provide as part of this application and the hiring process will be true and complete.', 'truth'],
    ['I hereby certify that the information provided is true and complete to the best of my knowledge. I understand that false or incomplete information may result in disqualification from employment consideration.', 'truth'],
    ['Подтверждаю, что сведения в отклике достоверны', 'truth'],
  ])('ставит: %s', (label, kind) => expect(mandatedLabel(label)).toBe(kind));

  it.each([
    'I agree to receive text messages about my application',
    'I consent to receive SMS messages',
    'I agree to the terms and to receive marketing emails',
    'I agree to the terms and conditions. Send me the newsletter.',
    'I agree to have my personal data processed by Acme for the purpose of recruitment for other positions than the one I have initially applied for.',
    'I agree to the privacy policy and to sharing my data with partners',
    'I consent to the transfer of my personal data to third parties',
    'Согласен на обработку персональных данных и их передачу партнёрам',
    'Согласен с условиями и рассылкой новостей',
    'I certify that answers given herein are true and complete. I authorize Acme and its agents to conduct an investigation of all statements contained in this application.',
    'I certify that the information is true and that I am at least 18 years of age',
    'I confirm that I have the right to work and the information is correct',
    'By checking this box you confirm you full working rights with no restrictions.',
    'I agree to the terms, including binding arbitration',
    'I agree to the Terms. I will relocate at my own expense.',
    'I understand that false information may result in dismissal',
    'I understand that I am required to abide by all rules and regulations of Acme.  Bring your own laptop.',
    'I understand that I am required to abide by all rules and regulations of Acme.',
    'I agree to the terms and accept any salary you propose',
    'I am not a robot',
    'I do not agree to the terms',
    'I have read the job description',
    'Yes',
    '',
    `I agree to the terms ${'x'.repeat(2_000)}`,
  ])('оставляет кандидату: %s', (label) => expect(mandatedLabel(label)).toBeNull());
});
