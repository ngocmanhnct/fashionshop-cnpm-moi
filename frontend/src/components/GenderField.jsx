import { GENDERS } from '../services/registerForm';

/**
 * Hàng nút chọn giới tính của form đăng ký và hồ sơ. Không bắt buộc: bấm lại vào mục đang chọn để bỏ
 * chọn. value là '' khi chưa chọn.
 */
function GenderField({ value, onChange, error }) {
  return (
    <fieldset className="auth-radios">
      <legend>Giới tính (không bắt buộc)</legend>
      {GENDERS.map((gender) => (
        <label key={gender.value}>
          <input
            type="radio"
            name="gender"
            value={gender.value}
            checked={value === gender.value}
            onChange={() => onChange(gender.value)}
            onClick={() => value === gender.value && onChange('')}
          />
          {gender.label}
        </label>
      ))}
      {error && <span className="field-error">{error}</span>}
    </fieldset>
  );
}

export default GenderField;
