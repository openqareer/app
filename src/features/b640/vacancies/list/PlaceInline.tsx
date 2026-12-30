/** « · город · формат» после компании в строке на 390. Чего нет, того нет: без пустых мест и точек. */
export function PlaceInline({
  place,
  format,
}: {
  readonly place: string;
  readonly format: string;
}) {
  const named = format && !place.toLowerCase().includes(format.toLowerCase()) ? format : '';
  if (!place && !named) return null;
  return (
    <span className="vt-geo-u">
      {place || named}
      {place && named ? <small className="vt-fmt-u">{named}</small> : null}
    </span>
  );
}
