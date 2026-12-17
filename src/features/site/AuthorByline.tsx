import React from 'react';
import { AUTHOR, AUTHOR_PHOTO_PATH } from '../../../shared/author';

/** Карточка автора в статье: фото из профиля, имя, должность, одна фраза. */
export function AuthorByline({
  name = AUTHOR.name,
  jobTitle = AUTHOR.jobTitle,
  note = AUTHOR.note,
}: {
  readonly name?: string;
  readonly jobTitle?: string;
  readonly note?: string;
}) {
  return (
    <div className="oq-guide-byline">
      <img src={AUTHOR_PHOTO_PATH} alt="" width={40} height={40} loading="lazy" />
      <p>
        <a href={AUTHOR.linkedin} rel="author noopener">
          <b>{name}</b>
        </a>
        <span>{jobTitle}</span>
        <small>{note}</small>
      </p>
    </div>
  );
}
