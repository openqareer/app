import type { LegalSection } from './legalContent';
import { LEGAL_OPERATOR } from './legalContent';
import { OPERATOR_NAME } from './legalOperatorEn';

/** English translation of the Russian terms (pack 1.11). The Russian text prevails. */
export const TERMS_EN: readonly LegalSection[] = [
  {
    heading: `1. General Provisions`,
    blocks: [
      {
        kind: 'paragraph',
        text: `This Terms of Use agreement is a public offer and sets out the rules for accessing and using the OpenQareer service, a career workspace for candidates.`,
      },
      {
        kind: 'paragraph',
        text: `The operator of the service is ${OPERATOR_NAME}, INN ${LEGAL_OPERATOR.inn}, OGRNIP ${LEGAL_OPERATOR.ogrnip}.`,
      },
      {
        kind: 'paragraph',
        text: `By using the service, the user confirms that they are at least 16 years old and that they accept this agreement.`,
      },
      {
        kind: 'paragraph',
        text: `The law of the Russian Federation applies to the relationship between the parties.`,
      },
    ],
  },
  {
    heading: `2. Account and Registration`,
    blocks: [
      {
        kind: 'paragraph',
        text: `To access the workspace, the user creates an account by providing a name, an email address and a password. The account name is derived from the email address.`,
      },
      {
        kind: 'paragraph',
        text: `The user must provide accurate data and keep it up to date, and is responsible for keeping access to the account secure.`,
      },
      {
        kind: 'paragraph',
        text: `At registration, the user accepts this agreement as a public offer and separately gives consent to the processing of personal data. The Personal Data Processing Policy (openqareer.com/en/legal/privacy) and section 10 on the limits of the service form part of the agreement. The operator stores the version of the accepted pack and the time of acceptance.`,
      },
    ],
  },
  {
    heading: `3. Candidate Materials`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The user may upload resumes, profile exports and supporting documents, and may enter answers about their career context.`,
      },
      {
        kind: 'paragraph',
        text: `The user confirms that they have the right to upload such materials. It is prohibited to upload materials obtained unlawfully, or personal data of third parties without a legal basis.`,
      },
      {
        kind: 'paragraph',
        text: `The user understands that resumes and career answers may contain sensitive information. Such information is processed in accordance with the consent to the processing of personal data.`,
      },
    ],
  },
  {
    heading: `4. Connecting External Platforms`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Job search platforms are connected in the OpenQareer desktop application through a browser session that the user opens and confirms themselves. Passwords for those platforms are not passed to the operator and are not stored by it.`,
      },
      {
        kind: 'paragraph',
        text: `The service does not perform any actions in the user's accounts on external platforms without the user's confirmation or instruction given in the interface.`,
      },
      {
        kind: 'paragraph',
        text: `The user assesses for themselves whether their actions comply with the rules of external platforms and is responsible for those actions. The operator is not a party to the relationship between the user and such platforms.`,
      },
    ],
  },
  {
    heading: `5. Rules of Conduct`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The user undertakes not to disrupt the operation of the service, not to use automated means of abuse, not to attempt to gain unauthorised access and not to circumvent restrictions.`,
      },
      {
        kind: 'paragraph',
        text: `Threats, harassment, discrimination, unlawful content and other actions that break the law or infringe the rights of third parties are prohibited.`,
      },
    ],
  },
  {
    heading: `5a. Recording and Transcribing Conversations`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The user may, at their own discretion, turn on recording of the audio of a call, such as a job interview, in the OpenQareer desktop application, or upload a recording file, in order to obtain a transcript and a review for personal preparation. For an uploaded file, the service automatically marks the lines with two speaker numbers based on the transcript text; the user may indicate which number refers to them. The operator does not turn on recording itself and does not record conversations without the user's command.`,
      },
      {
        kind: 'paragraph',
        text: `The user warrants that the recording and its upload to the service are lawful under the law of the country of each participant in the conversation, and do not breach confidentiality agreements, employer rules or any other obligations of the user. The user decides for themselves, and on their own responsibility, whether the other participants must be notified or their consent obtained.`,
      },
      {
        kind: 'paragraph',
        text: `The user is liable to the participants in the conversation and to third parties for any recording they have turned on or uploaded, and shall compensate the operator for losses incurred because of claims and demands based on an unlawful recording, to the extent permitted by the law of the Russian Federation.`,
      },
      {
        kind: 'paragraph',
        text: `Where a claim is justified, the operator may disable the recording function for the user and delete the transcript and review relating to the disputed recording.`,
      },
      {
        kind: 'paragraph',
        text: `The operator uses a recording uploaded or turned on by the user for transcription, speaker labelling in an uploaded file and preparation of a review. Labelling and the review are generated automatically when the recording is ready and the user has the relevant screen open. Audio is not saved on the operator's servers and is deleted from memory immediately after speech recognition, including where an error occurs. The transcript and review are shown to the user in the service; the operator does not pass them to employers to assess the candidate. The operator passes the transcript text to technology providers of text processing for speaker labelling and preparation of the review, as described in the Personal Data Processing Policy. Arrangements that the user has transferred into a job application become part of the application notes and are used together with them.`,
      },
      {
        kind: 'paragraph',
        text: `Speaker labelling is generated automatically from the text, is designed for a conversation between two people and may contain errors. The user may indicate which of the two speakers they are; the service does not allow individual lines to be corrected. A review may also be generated from an unlabelled transcript.`,
      },
    ],
  },
  {
    heading: `6. Paid Plans`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Some features of the service may be provided for a fee. The contents of the plans, their price and the payment procedure are stated in the interface at the time of purchase.`,
      },
      {
        kind: 'paragraph',
        text: `Paid plans operate under the terms of this agreement; no separate offer is concluded.`,
      },
      {
        kind: 'paragraph',
        text: `Payment is accepted by the payment provider named in the interface at the time of purchase. Full bank card details are not passed to the operator and are not stored by it.`,
      },
      {
        kind: 'paragraph',
        text: `The price of a paid plan is shown in rubles when the interface language is Russian and in US dollars in all other languages. An active subscription keeps its currency, including on renewal. Payment is processed by the payment provider, so the amount charged in your card's currency may differ slightly.`,
      },
      {
        kind: 'paragraph',
        text: `If you have agreed to auto-renewal, the next period is paid for automatically at the price of your plan. You can turn off auto-renewal in your account at any time. The period already paid for remains available until it ends.`,
      },
    ],
  },
  {
    heading: `7. Intellectual Property Rights`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The rights to the service, its design, program code, databases, texts and structure belong to the OpenQareer rights holders. The user receives no rights to the service other than the right to use it for personal purposes within the limits of this agreement.`,
      },
      {
        kind: 'paragraph',
        text: `Materials uploaded by the user remain the user's materials. The operator processes them only to provide the service functions chosen by the user.`,
      },
    ],
  },
  {
    heading: `8. Restriction of Access`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator may restrict or block the user's access in the event of a breach of the agreement, suspected fraud, abuse, security threats or requirements of law.`,
      },
    ],
  },
  {
    heading: `9. Changes to the Agreement`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator may issue a new version of the agreement. The current version and its publication date are stated at the beginning of the document; earlier acceptances are kept with the version that the user accepted.`,
      },
    ],
  },
  {
    heading: `10. Limits of the Service`,
    blocks: [
      {
        kind: 'paragraph',
        text: `OpenQareer is not a recruitment agency and does not provide job placement services. The service helps the candidate to build a profile, prepare materials and find vacancies; the relationship with an employer arises directly between the candidate and the employer.`,
      },
      {
        kind: 'paragraph',
        text: `The operator does not guarantee that the user will receive a job offer, an interview invitation, a reply from an employer, a particular level of income or any other specific result of a job search.`,
      },
      {
        kind: 'paragraph',
        text: `The service does not act in the candidate's accounts on platforms without the candidate's confirmation or instruction given in the interface. Connection is performed in the desktop application through a browser session that the candidate opens themselves.`,
      },
      {
        kind: 'paragraph',
        text: `The candidate assesses for themselves whether their actions comply with the rules of external platforms. The operator is not responsible for the decisions of those platforms regarding the candidate's account.`,
      },
      {
        kind: 'paragraph',
        text: `Career recommendations, role hypotheses, market assessments, prepared texts, transcripts and reviews of conversations, speaker labelling and speech metrics are informational and auxiliary in nature and may contain errors. The candidate makes decisions independently and is responsible for their consequences.`,
      },
      {
        kind: 'paragraph',
        text: `The service does not provide legal, tax, migration, financial or medical services. The candidate resolves questions of visa support, work permits and taxation with specialists in those fields.`,
      },
      {
        kind: 'paragraph',
        text: `Information about vacancies comes from external sources and reflects what the source had published at the time of retrieval. The operator does not guarantee that it is complete, accurate or up to date, and is not responsible for the content of employers' job postings.`,
      },
    ],
  },
];
