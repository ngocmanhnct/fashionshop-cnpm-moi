import { useId, useState } from 'react';
import { t } from '../i18n';
import Icon from './Icon';

/**
 * Ô nhập có nhãn ở trên và biểu tượng bên trái trong ô; ô mật khẩu có thêm nút hiện, ẩn. required thì nhãn có
 * dấu sao đỏ. Lỗi (nếu có) hiện dưới ô. Nhãn nối bằng htmlFor chứ không bọc ô như FormField, để tên nút
 * hiện, ẩn không lẫn vào tên ô.
 */
function IconField({ icon, label, error, type = 'text', required = false, ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const toggleLabel = visible ? t('auth.hidePassword') : t('auth.showPassword');

  return (
    <div className="field icon-field">
      <label htmlFor={id} className={required ? 'field-label is-required' : 'field-label'}>
        {label}
      </label>
      <div className="icon-field-box">
        <Icon name={icon} size={20} />
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="icon-field-toggle"
            aria-label={`${toggleLabel}: ${label}`}
            title={toggleLabel}
            onClick={() => setVisible(!visible)}
          >
            <Icon name={visible ? 'eye' : 'eyeOff'} size={20} />
          </button>
        )}
      </div>
      {error && (
        <span id={errorId} className="field-error">
          {error}
        </span>
      )}
    </div>
  );
}

export default IconField;
