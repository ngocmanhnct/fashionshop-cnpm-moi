import { Fragment } from 'react';

// Nét vẽ trong khung 48x48, tâm ở (0, 0). turn: góc nghiêng cho hình đỡ cứng.
const DRAWINGS = [
  {
    key: 'hanger',
    turn: -8,
    d: 'M0-5v-3c0-3 5-3 5-7a5 5 0 0 0-10 0M0-5-20 9a2.5 2.5 0 0 0 1.5 4.5h37A2.5 2.5 0 0 0 20 9Z',
  },
  {
    key: 'dress',
    turn: 6,
    d: 'M-7-21v8m14-8v8M-7-13Q0-7 7-13L5-2 17 18Q0 24-17 18L-5-2ZM-5-2H5M-4 5l-4 14M4 5l4 14',
  },
  { key: 'bag', turn: -6, d: 'M-15-5h30l4 23h-38ZM-8 1v-9a8 8 0 0 1 16 0v9' },
  {
    key: 'shirt',
    turn: 7,
    d: 'M-8-17-21-9-15 2-10-1V18H10V-1L15 2 21-9 8-17Q0-9-8-17Z',
  },
  {
    key: 'heel',
    turn: -4,
    d: 'M-19-13C-13-1-4 5 8 7c8 1 12 3 12 8H5C-5 15-9 5-15 2l-1 14h-3Z',
  },
];

const STAR = 'M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z';

/**
 * Trang trí thanh trên cùng: dải sóng tím nhạt từ giữa sang phải, bên trên là vài nét vẽ thời trang xen kẽ
 * ngôi sao. Màn hình hẹp chỉ còn sóng (index.css).
 */
function HeaderArt() {
  return (
    <div className="header-art" aria-hidden="true">
      <svg className="header-waves" viewBox="0 0 1000 70" preserveAspectRatio="none">
        <path d="M0 70C140 66 210 26 360 30S600 62 740 34 920 4 1000 8V70Z" />
        <path d="M220 70C360 66 440 44 580 50S800 58 1000 30V70Z" />
      </svg>
      <div className="header-drawings">
        {DRAWINGS.map(({ key, turn, d }, index) => (
          <Fragment key={key}>
            {index > 0 && (
              <svg
                className={index % 2 ? 'header-star is-high' : 'header-star'}
                viewBox="-8 -8 16 16"
              >
                <path d={STAR} />
              </svg>
            )}
            <svg className="header-drawing" viewBox="-24 -24 48 48">
              <path d={d} transform={`rotate(${turn})`} />
            </svg>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default HeaderArt;
