import type { LegalSection } from './legalContent';
import { LEGAL_OPERATOR } from './legalContent';
import { OPERATOR_NAME } from './legalOperatorEn';

/** English translation of the Russian privacy (pack 1.11). The Russian text prevails. */
export const PRIVACY_EN: readonly LegalSection[] = [
  {
    heading: `1. Operator and Register of Operators`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The personal data operator is ${OPERATOR_NAME}, INN ${LEGAL_OPERATOR.inn}, OGRNIP ${LEGAL_OPERATOR.ogrnip}. Email address for enquiries about the processing of personal data: ${LEGAL_OPERATOR.privacyEmail}.`,
      },
      {
        kind: 'paragraph',
        text: `The operator is entered in the register of personal data operators of Roskomnadzor, registration number ${LEGAL_OPERATOR.registryNumber}, basis: Order No. 388 of 21.07.2026.`,
      },
    ],
  },
  {
    heading: `2. Legal Grounds for Processing`,
    blocks: [
      {
        kind: 'list',
        items: [
          `the data subject's consent to the processing of personal data, which the user gives at registration (clause 1 of part 1 of Article 6 of Federal Law 152-FZ);`,
          `performance of the agreement with the user, to which the user is a party: maintaining the account, operation of service functions, paid plans (clause 5 of part 1 of Article 6);`,
          `compliance with legal requirements: record-keeping and document retention, responses to requests from state authorities (clause 2 of part 1 of Article 6).`,
        ],
      },
      {
        kind: 'paragraph',
        text: `Special categories of data, if the user has included them in their materials, are processed only with the user's consent (part 1 of Article 10 of Federal Law 152-FZ).`,
      },
    ],
  },
  {
    heading: `3. Categories of Data Subjects`,
    blocks: [
      {
        kind: 'list',
        items: [
          `website visitors;`,
          `registered users (candidates);`,
          `persons who contact support;`,
          `third parties about whom the user has provided information in uploaded materials;`,
          `the user's conversation partners: voice and content of the conversation in recordings turned on or uploaded by the user, name, if the user has stated it, and information mentioned in the conversation about the conversation partner and other people.`,
        ],
      },
    ],
  },
  {
    heading: `4. Categories of Personal Data`,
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
    heading: `5. Special Categories of Data`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The service does not request special categories of personal data: information about health, ethnic origin, religious, philosophical and political views, or intimate life. No function requires them to be provided.`,
      },
      {
        kind: 'paragraph',
        text: `If the user has included such information in a resume, documents, correspondence or a conversation recording, the operator processes it only on the basis of the user's consent and only for the functions the user has chosen, as well as for support, security and protection of rights. Such information can be deleted together with the material that contains it.`,
      },
    ],
  },
  {
    heading: `6. Purposes of Processing`,
    blocks: [
      {
        kind: 'list',
        items: [
          `registration and account management;`,
          `confirmation of age 16+;`,
          `structuring the resume and building a career profile;`,
          `preparing career recommendations and working role hypotheses;`,
          `matching and regular selection of vacancies;`,
          `connecting job search platforms at the user's initiative;`,
          `preparing materials for job applications;`,
          `checking skills and assessing answers;`,
          `transcribing conversation recordings, labelling speakers and reviewing them for the user's personal preparation;`,
          `sending emails and notifications about account activity;`,
          `user support;`,
          `security, prevention of abuse and investigation of incidents;`,
          `recording acceptance of legal documents;`,
          `compliance with legal requirements and record-keeping;`,
          `setting up and performing paid plans, if the user has purchased them.`,
        ],
      },
      {
        kind: 'paragraph',
        text: `To choose the country in which the account is stored, we determine the region from indirect indicators: the browser's language and regional settings, the country of connection by IP address, the email domain, the country and city from the resume, the currency of the vacancies you choose. We do not ask about citizenship. We store separately only the result: the region, the date of calculation and the list of indicators that applied. The region may be reviewed over time. This information is stored for as long as the account.`,
      },
      {
        kind: 'paragraph',
        text: `We determine the country from the IP address on our own servers using the IP Geolocation by DB-IP database (https://db-ip.com), CC BY 4.0 licence: to calculate the account region and the country in the aggregate statistics of page openings and, if you have consented to statistics, also the visitor's country and city in our Matomo system. The IP address is not passed to third parties for this purpose. It is not included in the result of the region calculation, and in the statistics it is stored in truncated form.`,
      },
    ],
  },
  {
    heading: `7. Technological Processing`,
    blocks: [
      {
        kind: 'paragraph',
        text: `To structure resumes, prepare career materials, check skills and assess answers, the operator engages technology providers of text processing. The content of the user's materials and the necessary context entered by the user, including the user's answers, are passed to these providers.`,
      },
      {
        kind: 'paragraph',
        text: `Registration, authorisation and payment data from the account are not passed to technology providers of text processing; information that was mentioned in a conversation or entered into materials is passed as part of that text.`,
      },
      {
        kind: 'paragraph',
        text: `To transcribe conversation recordings that the user has turned on or uploaded, the operator engages a speech recognition provider, which may be located outside the Russian Federation. In the request, the operator requires processing without storage and without data collection. In a recording made in the application, participants are distinguished by the audio source (microphone or system audio). In an uploaded file, the service marks lines with two speaker numbers based on the transcript text, and the user may indicate which number is theirs. Audio is not used for labelling, voice profiles are not created, and identity is not established by voice. The speaker number for each line, the user's choice, the status and time of labelling and a checksum of the transcript are stored.`,
      },
      {
        kind: 'paragraph',
        text: `For speaker labelling and preparation of a review, the transcript text, including the words of the conversation partner, is passed to technology providers of text processing, which may be located outside the Russian Federation. In the request, the operator prohibits the provider from collecting this data. The operator does not promise that the provider does not store this text.`,
      },
      {
        kind: 'paragraph',
        text: `The set of engaged providers may change, including in favour of providers located in the territory of the Russian Federation. The operator does not claim that no third parties are engaged in the processing.`,
      },
    ],
  },
  {
    heading: `8. Connecting External Platforms`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Platforms are connected in the desktop application through a browser session that the user opens and confirms themselves. Platform login credentials are not passed to the operator and are not stored by it.`,
      },
      {
        kind: 'paragraph',
        text: `The operator stores only the profile information that the user has imported into the service, and a service record of the fact and time of connection.`,
      },
      {
        kind: 'paragraph',
        text: `The desktop application may connect to LinkedIn through the operator's servers in Germany and the USA, and to employers' websites through the operator's server in Germany. The contents of secure pages, application forms and passwords are not visible to these servers. Your IP address, the website address and the time of connection are visible.`,
      },
    ],
  },
  {
    heading: `9. Cookies and Technical Storage`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The service does not use advertising cookies. Traffic counters are connected on public pages (home page, FAQ, support, legal documents): Yandex Metrica (Yandex LLC, Russian Federation) and Matomo, the operator's own statistics system (address stats.openqareer.com, operator's server in the Russian Federation; Matomo stores the IP address in truncated form, keeps the visit log for no more than 180 days and does not pass data to third parties). They set cookies and receive the IP address, information about the browser and device, addresses of pages visited and actions on the page: clicks, scrolling, following of links; Metrica may also record the visitor's session (Webvisor); Matomo does not record sessions. The counters are loaded only after the visitor has clicked "Accept" in the cookie notice; before that, and after refusal, they are not loaded and do not set cookies. Without counters, the server keeps aggregate statistics of public page openings: section, referral source, country and device type. The IP address is not stored for it, no cookies are set, and individual visitors are not distinguished.`,
      },
      {
        kind: 'paragraph',
        text: `Purpose: to understand which pages are read and where visitors get lost, in order to improve the site. The counters are not used for advertising and are not linked to the account. The counters are not loaded in the account area or on the login and registration pages; only the steps described below are counted, with your separate consent. The public pages contain no forms for entering personal data. Consent can be withdrawn at any time using the "Cookie settings" link at the bottom of any public page; you can also block cookies and scripts in your browser settings. The site also works without the counters. Send any request to delete data associated with your identifier to the operator's address in section 14.`,
      },
      {
        kind: 'paragraph',
        text: `Separately, and only with your consent, Matomo counts steps in the account area: registration completed, resume uploaded, role selected, vacancy opened, application sent, plan selected, payment completed. Consent is requested by a separate notice on the login and registration pages ("Accept" or "Decline"), is valid for one year and does not depend on consent to the counters on public pages; you can change or withdraw it in "Cookie settings" at the bottom of the public pages, using the "Statistics in your account" switch. For each step, its name and the page address template without parameters (for example, /app/vacancies/:param) are transmitted. If you have also consented to Matomo on the public pages, a random visitor identifier from its cookie and the source from which you first came to the site are transmitted together with the step: this links the steps to your visits to the public pages. Matomo receives the IP address and browser information in the same way as on the public pages. Email, name, user identifier, resume text, vacancy title, company, role and payment amount are not transmitted, and sessions are not recorded. These statistics are not enabled in the desktop application.`,
      },
      {
        kind: 'paragraph',
        text: `A technical session cookie is used for login to work. A technical cookie is used to remember the site language. A local copy of the user's career answers is also saved in the user's browser so that the workspace opens without waiting; this copy is stored on the user's device and is cleared on logging out of the account.`,
      },
    ],
  },
  {
    heading: `10. Retention Periods`,
    blocks: [
      {
        kind: 'table',
        head: [`Data`, `Period`],
        rows: [
          [`account, profile and career answers`, `while the account is active`],
          [
            `resume, documents and profile facts`,
            `while the account is active or until deleted by the user`,
          ],
          [
            `correspondence with a career expert`,
            `while the account is active or until deleted by the user`,
          ],
          [
            `audio of conversation recordings`,
            `deleted immediately after speech recognition, including where an error occurs`,
          ],
          [
            `transcript, speaker labelling and review of conversation recordings, name of the conversation partner`,
            `while the account is active or until deleted at the user's request`,
          ],
          [
            `arrangements transferred into a job application`,
            `as application notes, including after the recording is deleted`,
          ],
          [`records of acceptance of legal documents`, `3 years from the date the contract ends`],
          [`payment events and accounting documents`, `at least 5 years, as required by law`],
          [`security logs`, `up to 12 months`],
          [`support enquiries`, `up to 3 years`],
          [
            `traffic counter cookies`,
            `no more than 2 years; data in the counters themselves according to the provider's retention periods`,
          ],
          [`depersonalised statistical information`, `indefinitely`],
        ],
      },
      {
        kind: 'paragraph',
        text: `The operator may store certain data for longer if required by law, a dispute, an incident investigation or the protection of rights.`,
      },
      {
        kind: 'paragraph',
        text: `Deleted data may remain in backup copies until their scheduled replacement.`,
      },
    ],
  },
  {
    heading: `11. Transfer of Data to Third Parties`,
    blocks: [
      {
        kind: 'list',
        items: [
          `to technology providers of text processing (OpenRouter, OpenAI, Google), to the extent of the user's materials and the context entered by the user;`,
          `to technology providers of text processing, to the extent of the conversation transcript text, for speaker labelling and preparation of a review;`,
          `to a speech recognition provider, to the extent of the audio of a recording turned on or uploaded by the user, for transcription; in the request, the operator requires processing without storage;`,
          `to the Resend email delivery service: email address, name and text of the email;`,
          `to Telegram, if the user has connected notifications: identifier and text of messages;`,
          `to the public page traffic statistics service: Yandex Metrica;`,
          `to the payment provider when a paid plan is purchased;`,
          `to state authorities where there is a lawful request;`,
          `to other persons, if this is necessary to perform a contract, comply with the law or protect rights.`,
        ],
      },
    ],
  },
  {
    heading: `12. Cross-Border Transfer`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator notified Roskomnadzor of the cross-border transfer of personal data on 01.12.2026. A response from Roskomnadzor permitting such transfer was received on the same day. Transfers are made only to the countries and recipients listed below, and only for the purposes for which the user has given consent.`,
      },
      {
        kind: 'table',
        head: [`Country and recipients`, `What data and why`],
        rows: [
          [
            `USA: OpenRouter, OpenAI, Google LLC`,
            `content of resumes, documents and answers, transcript text and context entered by the user, for structuring resumes, career materials, skill checks and conversation reviews`,
          ],
          [
            `USA: Resend`,
            `email address, name and text of the email, for sending emails about account activity`,
          ],
          [
            `UAE: Telegram`,
            `Telegram user ID and username and text of messages, if the user has connected notifications`,
          ],
          [
            `Germany, China, the Netherlands`,
            `the same data as for text processing providers, if the user's request is processed by a contractor in these countries`,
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
        text: `The level of personal data protection in these countries may differ from that in Russia. Yandex Metrica processes data in the Russian Federation.`,
      },
      {
        kind: 'paragraph',
        text: `Audio of conversation recordings is passed to the speech recognition provider only at the command of the user who turned on or uploaded the recording; in the request, the operator requires processing without storage. The conversation transcript text is passed to text processing providers on the same terms.`,
      },
      {
        kind: 'paragraph',
        text: `Information about cross-border transfer is included in the consent to the processing of personal data: the countries, purposes, list of data and recipients are described there in the same way as here. The operator does not take a separate consent to cross-border transfer.`,
      },
    ],
  },
  {
    heading: `13. Rights of the Personal Data Subject`,
    blocks: [
      {
        kind: 'list',
        items: [
          `to receive information about the processing of their data;`,
          `to demand that data be corrected, blocked or destroyed;`,
          `to withdraw consent to processing;`,
          `to delete the account;`,
          `to request an export of available data;`,
          `to lodge a complaint with Roskomnadzor or a court.`,
        ],
      },
    ],
  },
  {
    heading: `14. Enquiries and Response Times`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Enquiries are sent to ${LEGAL_OPERATOR.privacyEmail} from the email address stated in the account. The operator responds within 10 working days from the day the enquiry is received. If more time is needed, the period is extended by no more than 5 working days, and the operator writes to explain why.`,
      },
      {
        kind: 'paragraph',
        text: `After consent is withdrawn, the operator stops processing and deletes the data within no more than 30 days, except for data it is required by law to retain.`,
      },
    ],
  },
  {
    heading: `15. Account Deletion`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The user may request deletion of the account. After deletion, some data may be retained in a limited scope for compliance with the law, record-keeping and protection of rights, for the periods stated in section 10.`,
      },
    ],
  },
  {
    heading: `16. Administrator Access`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Authorised staff of the operator may access user data only for support, security, compliance with the law and protection of rights. Access is restricted by role and logged.`,
      },
    ],
  },
  {
    heading: `17. Data Protection`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator applies organisational and technical protection measures: role-based access control, encryption of stored candidate materials, logging, backups and password protection.`,
      },
    ],
  },
  {
    heading: `18. Contacts`,
    blocks: [
      {
        kind: 'paragraph',
        text: `On questions about the processing of personal data: ${LEGAL_OPERATOR.privacyEmail}.`,
      },
    ],
  },
];
