/** Шаг «Отправка» отправленного отклика: отправить ещё раз нечем. */
export function SentAlready({ note }: { readonly note: string }) {
  return (
    <>
      <div className="col">
        <p role="status">{note}</p>
      </div>
      <div className="col" />
    </>
  );
}
