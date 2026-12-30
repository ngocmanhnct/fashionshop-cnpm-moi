const PERSON = 'M0-34a15 15 0 1 0 0-30 15 15 0 0 0 0 30Zm-27 40a27 34 0 0 1 54 0q-27 12-54 0Z';
const STAR = 'M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z';

// Bong bóng quanh nhóm người: tâm, bán kính, nét vẽ trong khung 24x24.
const BUBBLES = [
  { x: 52, y: 38, r: 21, d: 'M4 5h2l2 10h9l2-7H7M9 19h.01M16 19h.01' },
  {
    x: 268,
    y: 32,
    r: 23,
    d: 'M12 19.5C5 15 3.5 11.5 3.5 9a4.3 4.3 0 0 1 8.5-1.2A4.3 4.3 0 0 1 20.5 9c0 2.5-1.5 6-8.5 10.5Z',
  },
  { x: 304, y: 106, r: 19, d: 'M4 12V5h7l9 9-7 7-9-9Zm4-3h.01' },
];

/** Hình nhóm khách đứng trên bục ở ô mở đầu trang phân nhóm, chỉ để trang trí. */
function SegmentArt() {
  return (
    <svg className="segment-art" viewBox="0 0 340 160" aria-hidden="true">
      <path className="is-base" d="M72 118v14c0 12 44 22 98 22s98-10 98-22v-14Z" />
      <ellipse className="is-top" cx="170" cy="118" rx="98" ry="21" />
      <path className="is-back" d={PERSON} transform="translate(124 108) scale(.86)" />
      <path className="is-back" d={PERSON} transform="translate(216 108) scale(.86)" />
      <path className="is-front" d={PERSON} transform="translate(170 116) scale(1.28)" />
      {BUBBLES.map(({ x, y, r, d }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle className="is-bubble" r={r} />
          <path className="is-line" d={d} transform="translate(-12 -12)" />
        </g>
      ))}
      <path className="is-star" d={STAR} transform="translate(18 82)" />
      <path className="is-star" d={STAR} transform="translate(214 14) scale(.7)" />
      <path className="is-star" d={STAR} transform="translate(292 72) scale(.6)" />
    </svg>
  );
}

export default SegmentArt;
