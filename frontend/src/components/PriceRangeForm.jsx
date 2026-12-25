import { useState } from 'react';
import { formatPrice } from '../services/format';

const PRICE_PATTERN = /^\d{1,15}$/;
// Thanh kéo chỉ tới mức này; kéo tới đầu mút phải nghĩa là không giới hạn. Giá cao hơn thì gõ vào ô.
const SLIDER_MAX = 5_000_000;
const SLIDER_STEP = 50_000;

/** Vị trí nút kéo theo chữ trong ô; ô trống hoặc gõ sai thì nằm ở đầu mút (fallback). */
function toSliderValue(text, fallback) {
  return PRICE_PATTERN.test(text.trim()) ? Math.min(Number(text), SLIDER_MAX) : fallback;
}

/**
 * Khoảng giá (VNĐ, số nguyên không âm): gõ vào ô hoặc kéo thanh trượt, chỉ áp dụng khi bấm "Áp
 * dụng" và giá thấp nhất không lớn hơn giá cao nhất. Nơi dùng đặt key theo giá trị trên URL để ô
 * nhập tạo lại khi URL đổi.
 */
function PriceRangeForm({ minPrice, maxPrice, onApply }) {
  const [min, setMin] = useState(minPrice == null ? '' : String(minPrice));
  const [max, setMax] = useState(maxPrice == null ? '' : String(maxPrice));
  const [error, setError] = useState('');

  const low = toSliderValue(min, 0);
  const high = toSliderValue(max, SLIDER_MAX);

  const slideLow = (event) => {
    const value = Math.min(Number(event.target.value), high);
    setMin(value === 0 ? '' : String(value));
  };
  const slideHigh = (event) => {
    const value = Math.max(Number(event.target.value), low);
    setMax(value === SLIDER_MAX ? '' : String(value));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const minText = min.trim();
    const maxText = max.trim();
    if ((minText && !PRICE_PATTERN.test(minText)) || (maxText && !PRICE_PATTERN.test(maxText))) {
      setError('Giá phải là số nguyên không âm (VNĐ).');
      return;
    }
    const nextMin = minText ? Number(minText) : null;
    const nextMax = maxText ? Number(maxText) : null;
    if (nextMin !== null && nextMax !== null && nextMin > nextMax) {
      setError('Giá thấp nhất phải nhỏ hơn hoặc bằng giá cao nhất.');
      return;
    }
    setError('');
    onApply(nextMin, nextMax);
  };

  const track = {
    '--low': `${(Math.min(low, high) / SLIDER_MAX) * 100}%`,
    '--high': `${(high / SLIDER_MAX) * 100}%`,
  };

  return (
    <form className="filter-group" onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend className="filter-title">Khoảng giá (VNĐ)</legend>
        <div className="price-range">
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder="Từ"
            aria-label="Giá thấp nhất"
          />
          <span aria-hidden="true">–</span>
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder="Đến"
            aria-label="Giá cao nhất"
          />
        </div>
        <div className="price-slider" style={track}>
          {/* 2 nút trùng nhau ở nửa phải thì nút giá thấp nằm trên để còn kéo ngược lại được */}
          <input
            type="range"
            className={low > SLIDER_MAX / 2 ? 'is-front' : undefined}
            min={0}
            max={SLIDER_MAX}
            step={SLIDER_STEP}
            value={low}
            onChange={slideLow}
            aria-label="Kéo chọn giá thấp nhất"
            aria-valuetext={formatPrice(low)}
          />
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={SLIDER_STEP}
            value={high}
            onChange={slideHigh}
            aria-label="Kéo chọn giá cao nhất"
            aria-valuetext={formatPrice(high)}
          />
        </div>
        <div className="price-slider-ends" aria-hidden="true">
          <span>{formatPrice(0)}</span>
          <span>{formatPrice(SLIDER_MAX)}+</span>
        </div>
      </fieldset>
      {error && <span className="field-error">{error}</span>}
      <button type="submit" className="btn btn-ghost btn-block btn-sm">
        Áp dụng
      </button>
    </form>
  );
}

export default PriceRangeForm;
