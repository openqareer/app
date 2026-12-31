import type { LegalSection } from './legalContent';
import { LEGAL_OPERATOR } from './legalContent';
import { OPERATOR_NAME } from './legalOperatorEn';

/** English translation of the Russian consent (pack 1.11). The Russian text prevails. */
export const CONSENT_EN: readonly LegalSection[] = [
  {
    heading: `Subject of the Consent`,
    blocks: [
      {
        kind: 'paragraph',
        text: `I, a user of the OpenQareer service, freely, of my own will and in my own interest, give consent to the operator: ${OPERATOR_NAME}, INN ${LEGAL_OPERATOR.inn}, OGRNIP ${LEGAL_OPERATOR.ogrnip}, address: ${LEGAL_OPERATOR.address} (Ivanteyevka, Pushkino, Moscow Region, Russian Federation). The consent is given to the processing of my personal data, including its transfer abroad, on the terms below.`,
      },
    ],
  },
  {
    heading: `1. Scope of Data`,
    blocks: [
      {
        kind: 'list',
        items: [
          `email address, name, account name;`,
          `account and settings data, password hash, information about login sessions;`,
          `answers to the career assessment: role, search regions, work format, constraints, pace of search;`,
          `resume text, uploaded documents and text extracted from them;`,
          `information from profiles on external platforms that the user has imported themselves;`,
          `profile facts generated from the resume, and their confirmation status;`,
          `data on mobility and relocation plans, if the user has completed the "Relocation" section;`,
          `correspondence with a career expert inside the service;`,
          `audio of conversation recordings for the duration of speech recognition, transcript text and line timings, speaker number for each line, speech metrics calculated from the transcript, the conversation review and arrangements transferred by the user into a job application;`,
          `data of the user's conversation partners contained in a recording or materials: voice and content of the conversation, name, if the user has stated it, information about the conversation partner and other people;`,
          `subscriptions to vacancy selections and the results of those selections;`,
          `information about acceptance of legal documents: pack version and time;`,
          `technical data: IP address, user-agent, request and error logs;`,
          `support enquiries;`,
          `Telegram user ID and username, if the user has connected notifications;`,
          `payment events, without storing full bank card details.`,
        ],
      },
    ],
  },
  {
    heading: `2. Special Categories`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The service does not request information about health, ethnic origin, religious, philosophical and political views, or intimate life. If I myself include such information in a resume, documents, correspondence or a conversation recording, I consent to its processing exclusively for the service functions I have chosen, for support, security and protection of rights.`,
      },
    ],
  },
  {
    heading: `3. Purposes`,
    blocks: [
      {
        kind: 'list',
        items: [
          `registration and account management;`,
          `confirmation of age 16+;`,
          `structuring the resume and building a career profile;`,
          `preparing career recommendations and materials for job applications;`,
          `checking skills and assessing answers;`,
          `transcribing conversation recordings, labelling speakers and reviewing them for my preparation, if I turn on or upload a recording;`,
          `matching and regular selection of vacancies;`,
          `connecting job search platforms at my initiative;`,
          `sending emails and notifications about account activity;`,
          `support, security and compliance with the law;`,
          `setting up and performing paid plans, if I purchase them.`,
        ],
      },
    ],
  },
  {
    heading: `4. Operations on Data and Methods of Processing`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator may perform the following operations on the data: collection, recording, systematisation, accumulation, storage, clarification, updating, modification, retrieval, use, transfer, depersonalisation, blocking, deletion, destruction. Processing is carried out both with and without the use of automated means.`,
      },
    ],
  },
  {
    heading: `5. Transfer to Recipients and Abroad`,
    blocks: [
      {
        kind: 'paragraph',
        text: `I understand that, to structure resumes, prepare career materials, check skills, assess answers and review conversations, the operator passes to technology providers of text processing the content of my materials and the context I have entered, including my answers and transcript text. Registration, authorisation and payment data are not passed to such providers.`,
      },
      {
        kind: 'paragraph',
        text: `I consent to the transfer of data to the following countries and recipients. The operator notified Roskomnadzor of the cross-border transfer on 01.12.2026 and received a permitting response. The level of personal data protection in these countries may differ from that in Russia.`,
      },
      {
        kind: 'table',
        head: [`Country and recipients`, `What data and why`],
        rows: [
          [
            `USA: OpenRouter, OpenAI, Google LLC`,
            `content of resumes, documents and answers, transcript text and context I have entered, for text processing and conversation reviews`,
          ],
          [
            `USA: Resend`,
            `email address, name and text of the email, for sending emails about account activity`,
          ],
          [
            `UAE: Telegram`,
            `Telegram ID and name and text of messages, if I connect notifications`,
          ],
          [
            `Germany, China, the Netherlands`,
            `the same data as for text processing, if my request is processed by a contractor in these countries`,
          ],
          [
            `Germany and the USA: servers of the operator`,
            `IP address, website address and time of connection, for connecting the application to LinkedIn`,
          ],
          [
            `Germany: server of the operator`,
            `IP address, website address and time of connection, for connecting the application to employers' websites`,
          ],
        ],
      },
      {
        kind: 'paragraph',
        text: `Audio of a conversation recording is passed to the speech recognition provider only at my command; the operator requires processing without storage. The transcript text may contain the words of the conversation partner: I am responsible for the lawfulness of the recording, as stated in the Terms of Use.`,
      },
    ],
  },
  {
    heading: `6. Period of Validity`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The consent is valid from the moment of registration until the purposes of processing are achieved, the account is deleted or the consent is withdrawn, except where the operator is entitled to continue processing under law, a contract or for the protection of rights. Retention periods for particular data are stated in the Personal Data Processing Policy.`,
      },
    ],
  },
  {
    heading: `7. Withdrawal of Consent`,
    blocks: [
      {
        kind: 'paragraph',
        text: `I may withdraw the consent at any time by sending a request to ${LEGAL_OPERATOR.privacyEmail} from the email address in my account. The operator will stop processing and delete the data within no more than 30 days, except for data it is required by law to retain. I understand that withdrawing consent may make it impossible to use particular functions or the service as a whole.`,
      },
    ],
  },
];
