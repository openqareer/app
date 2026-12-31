import type { QuestionnaireQuestion } from '../../../../shared/applicationQuestionnaire';

/** B1012: документы, с которыми вопрос просит согласиться; открываются во внешнем браузере. */
export function QuestionLinks({ links }: Pick<QuestionnaireQuestion, 'links'>) {
  if (!links?.length) return null;
  return (
    <div>
      {links.map(({ url, text }) => (
        <a className="row-act" key={url} href={url} target="_blank" rel="noopener noreferrer">
          {text}
        </a>
      ))}
    </div>
  );
}
