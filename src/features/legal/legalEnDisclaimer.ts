import type { LegalSection } from './legalContent';

/** English translation of the Russian disclaimer (pack 1.11). The Russian text prevails. */
export const DISCLAIMER_EN: readonly LegalSection[] = [
  {
    heading: `1. Not a Recruitment Agency`,
    blocks: [
      {
        kind: 'paragraph',
        text: `OpenQareer is not a recruitment agency and does not provide job placement services. The service helps the candidate to build a profile, prepare materials and find vacancies; the relationship with an employer arises directly between the candidate and the employer.`,
      },
    ],
  },
  {
    heading: `2. No Guarantee of Employment`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The operator does not guarantee that the user will receive a job offer, an interview invitation, a reply from an employer, a particular level of income or any other specific result of a job search.`,
      },
    ],
  },
  {
    heading: `3. Actions in Candidate Accounts`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The service does not act in the candidate's accounts on platforms without the candidate's confirmation or instruction given in the interface. Connection is performed in the desktop application through a browser session that the candidate opens themselves.`,
      },
      {
        kind: 'paragraph',
        text: `The candidate assesses for themselves whether their actions comply with the rules of external platforms. The operator is not responsible for the decisions of those platforms regarding the candidate's account.`,
      },
    ],
  },
  {
    heading: `4. Nature of Recommendations`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Career recommendations, role hypotheses, market assessments, prepared texts, transcripts and reviews of conversations, speaker labelling and speech metrics are informational and auxiliary in nature and may contain errors. The candidate makes decisions independently and is responsible for their consequences.`,
      },
    ],
  },
  {
    heading: `5. Not a Legal, Tax or Medical Service`,
    blocks: [
      {
        kind: 'paragraph',
        text: `The service does not provide legal, tax, migration, financial or medical services. The candidate resolves questions of visa support, work permits and taxation with specialists in those fields.`,
      },
    ],
  },
  {
    heading: `6. Data from External Sources`,
    blocks: [
      {
        kind: 'paragraph',
        text: `Information about vacancies comes from external sources and reflects what the source had published at the time of retrieval. The operator does not guarantee that it is complete, accurate or up to date, and is not responsible for the content of employers' job postings.`,
      },
    ],
  },
];
