import { useId, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { changePassword, updateProfile } from '../services/authApi';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { shopUrl } from '../services/shopUrl';
import Avatar from './Avatar';
import AvatarActions from './AvatarActions';
import FormField from './FormField';
import Icon from './Icon';
import IconField from './IconField';
import Modal from './Modal';

const NO_ERRORS = { error: '', fieldErrors: {} };

const savedForm = (user) => ({
  fullName: user.fullName,
  gender: user.gender ?? '',
  birthdate: user.birthdate ?? '',
  currentPassword: '',
  newPassword: '',
});

/** Liên kết quên mật khẩu (trang ở cửa hàng), mũi tên ở cuối; children là chữ trong từ điển. */
function ForgotLink({ children }) {
  return (
    <a href={shopUrl('/forgot-password')}>
      {children}
      <Icon name="arrowRight" size={16} />
    </a>
  );
}

/**
 * Hộp hồ sơ (chức năng 21): quản trị viên sửa họ tên, giới tính, ngày sinh và đổi mật khẩu của mình trong
 * cùng 1 form; email không đổi được. Nút Lưu chỉ gửi phần có thay đổi, xong thì đóng hộp. Nút Hủy trả
 * các ô về như đã lưu, hộp vẫn mở. Ảnh đại diện có hộp cắt và nút lưu riêng.
 */
function ProfileDialog({ onClose }) {
  const { user, updateUser } = useAuth();
  const showToast = useToast();
  const titleId = useId();
  const nameRef = useRef(null);
  const [form, setForm] = useState(() => savedForm(user));
  const [status, setStatus] = useState(NO_ERRORS);
  const [saving, setSaving] = useState(false);

  const saved = savedForm(user);
  const profileChanged =
    form.fullName.trim() !== saved.fullName ||
    form.gender !== saved.gender ||
    form.birthdate !== saved.birthdate;
  // Chỉ tính ô mật khẩu mới: trình duyệt hay tự điền sẵn ô mật khẩu hiện tại.
  const passwordChanged = form.newPassword !== '';
  const formChanged = Object.keys(saved).some((field) => form[field] !== saved[field]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleCancel = () => {
    setForm(saved);
    setStatus(NO_ERRORS);
    // Nút Hủy sắp bị khóa: đưa con trỏ về ô đầu để bàn phím không rơi ra ngoài hộp.
    nameRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus(NO_ERRORS);
    setSaving(true);
    try {
      // Đổi mật khẩu trước: gõ sai mật khẩu hiện tại (lỗi hay gặp nhất) thì chưa có gì bị lưu.
      if (passwordChanged) {
        await changePassword(form.currentPassword, form.newPassword);
        // Báo và xóa 2 ô ngay: lỡ bước lưu hồ sơ lỗi thì lần bấm Lưu sau không đổi mật khẩu lại.
        setForm({ ...form, currentPassword: '', newPassword: '' });
        showToast(t('profile.passwordChanged'));
      }
      if (profileChanged) {
        const account = await updateProfile({
          fullName: form.fullName.trim(),
          gender: form.gender || null,
          birthdate: form.birthdate || null,
        });
        updateUser(account);
        showToast(passwordChanged ? t('profile.savedWithPassword') : t('profile.saved'));
      }
      onClose();
    } catch (err) {
      setStatus({
        error: getErrorMessage(err, t('profile.saveError')),
        fieldErrors: getFieldErrors(err),
      });
      setSaving(false);
    }
  };

  return (
    <Modal
      className="profile-dialog"
      aria-labelledby={titleId}
      initialFocusRef={nameRef}
      onClose={onClose}
    >
      <div className="profile-dialog-head">
        <span className="profile-dialog-icon">
          <Icon name="user" size={24} />
        </span>
        <h2 id={titleId}>{t('profile.info')}</h2>
        <p className="profile-dialog-role">
          {t('profile.role')} <span>{user.role}</span>
        </p>
        <button
          type="button"
          className="icon-btn"
          aria-label={t('common.close')}
          title={t('common.close')}
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="profile-dialog-avatar">
          <Avatar name={user.fullName} url={user.avatarUrl} />
          <AvatarActions />
        </div>
        <IconField
          ref={nameRef}
          icon="user"
          label={t('profile.fullName')}
          error={status.fieldErrors.fullName}
          value={form.fullName}
          onChange={update('fullName')}
          autoComplete="name"
          required
        />
        <IconField
          icon="lock"
          label={t('profile.email')}
          value={user.email}
          autoComplete="username"
          readOnly
        />
        <div className="field-row">
          <FormField label={t('profile.gender')} error={status.fieldErrors.gender}>
            <span className="profile-dialog-select">
              <select value={form.gender} onChange={update('gender')}>
                <option value="">{t('profile.noGender')}</option>
                <option value="MALE">{t('customer.gender.MALE')}</option>
                <option value="FEMALE">{t('customer.gender.FEMALE')}</option>
                <option value="OTHER">{t('customer.gender.OTHER')}</option>
              </select>
              <Icon name="chevron" size={16} />
            </span>
          </FormField>
          <FormField label={t('profile.birthdate')} error={status.fieldErrors.birthdate}>
            <input type="date" value={form.birthdate} onChange={update('birthdate')} />
          </FormField>
        </div>
        <div className="field-row">
          <IconField
            icon="lock"
            type="password"
            label={t('profile.currentPassword')}
            error={status.fieldErrors.currentPassword}
            value={form.currentPassword}
            onChange={update('currentPassword')}
            autoComplete="current-password"
          />
          <IconField
            icon="lock"
            type="password"
            label={t('profile.newPassword')}
            error={status.fieldErrors.newPassword}
            value={form.newPassword}
            onChange={update('newPassword')}
            autoComplete="new-password"
          />
        </div>
        <p className="profile-dialog-forgot">
          <Trans i18nKey="profile.forgot" components={{ a: <ForgotLink /> }} />
        </p>
        {status.error && <p className="alert alert-error">{status.error}</p>}
        <div className="profile-dialog-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || !(profileChanged || passwordChanged)}
          >
            <Icon name="save" />
            {saving ? t('common.saving') : t('common.save')}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={saving || !formChanged}
            onClick={handleCancel}
          >
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default ProfileDialog;
