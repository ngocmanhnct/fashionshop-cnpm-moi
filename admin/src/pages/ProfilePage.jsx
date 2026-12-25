import { useState } from 'react';
import { Trans } from 'react-i18next';
import FormField from '../components/FormField';
import Icon from '../components/Icon';
import IconField from '../components/IconField';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { changePassword, updateProfile } from '../services/authApi';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import { shopUrl } from '../services/shopUrl';

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

/**
 * Trang /profile (chức năng 21): quản trị viên sửa họ tên, giới tính, ngày sinh và đổi mật khẩu của
 * mình; email không đổi được.
 */
function ProfilePage() {
  const { user } = useAuth();
  return (
    <div className="profile-page">
      <div className="page-header">
        <div>
          <h1>{t('profile.title')}</h1>
          <p className="muted">{t('profile.subtitle')}</p>
        </div>
      </div>
      <div className="profile-forms">
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </div>
  );
}

/** Đầu thẻ: biểu tượng trên nền tím nhạt, tiêu đề; children nằm sát mép phải. */
function CardHead({ id, icon, title, children }) {
  return (
    <div className="profile-card-head">
      <span className="profile-card-icon">
        <Icon name={icon} size={24} />
      </span>
      <h2 id={id}>{title}</h2>
      {children}
    </div>
  );
}

function ProfileForm({ user }) {
  const { updateUser } = useAuth();
  const showToast = useToast();
  const [form, setForm] = useState({
    fullName: user.fullName,
    gender: user.gender ?? '',
    birthdate: user.birthdate ?? '',
  });
  const [status, setStatus] = useState({ error: '', fieldErrors: {} });
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ error: '', fieldErrors: {} });
    setSaving(true);
    try {
      const account = await updateProfile({
        fullName: form.fullName.trim(),
        gender: form.gender || null,
        birthdate: form.birthdate || null,
      });
      updateUser(account);
      showToast(t('profile.saved'));
    } catch (err) {
      setStatus({
        error: getErrorMessage(err, t('profile.saveError')),
        fieldErrors: getFieldErrors(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="checkout-section" aria-labelledby="ho-so-thong-tin">
      <CardHead id="ho-so-thong-tin" icon="user" title={t('profile.info')}>
        <p className="profile-role">
          {t('profile.role')} <span>{user.role}</span>
        </p>
      </CardHead>
      <form onSubmit={handleSubmit} noValidate>
        <IconField
          icon="user"
          label={t('profile.fullName')}
          error={status.fieldErrors.fullName}
          value={form.fullName}
          onChange={update('fullName')}
          autoComplete="name"
          required
        />
        <IconField icon="lock" label={t('profile.email')} value={user.email} readOnly />
        <div className="field-row">
          <FormField label={t('profile.gender')} error={status.fieldErrors.gender}>
            <span className="profile-select">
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
        {status.error && <p className="alert alert-error">{status.error}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Icon name="save" />
          {saving ? t('common.saving') : t('profile.save')}
        </button>
      </form>
    </section>
  );
}

/** Liên kết quên mật khẩu (trang ở cửa hàng), mũi tên ở cuối; children là chữ trong từ điển. */
function ForgotLink({ children }) {
  return (
    <a href={shopUrl('/forgot-password')}>
      {children}
      <Icon name="arrowRight" size={16} />
    </a>
  );
}

function PasswordForm() {
  const showToast = useToast();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [status, setStatus] = useState({ error: '', fieldErrors: {} });
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      setStatus({
        error: '',
        fieldErrors: { confirmPassword: t('profile.passwordMismatch') },
      });
      return;
    }
    setStatus({ error: '', fieldErrors: {} });
    setSaving(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_PASSWORDS);
      showToast(t('profile.passwordChanged'));
    } catch (err) {
      setStatus({
        error: getErrorMessage(err, t('profile.passwordError')),
        fieldErrors: getFieldErrors(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="checkout-section" aria-labelledby="ho-so-mat-khau">
      <CardHead id="ho-so-mat-khau" icon="key" title={t('profile.changePassword')} />
      <form onSubmit={handleSubmit} noValidate>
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
        <IconField
          icon="lock"
          type="password"
          label={t('profile.confirmPassword')}
          error={status.fieldErrors.confirmPassword}
          value={form.confirmPassword}
          onChange={update('confirmPassword')}
          autoComplete="new-password"
        />
        <p className="profile-forgot">
          <Trans i18nKey="profile.forgot" components={{ a: <ForgotLink /> }} />
        </p>
        {status.error && <p className="alert alert-error">{status.error}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Icon name="key" />
          {saving ? t('profile.changing') : t('profile.changePassword')}
        </button>
      </form>
    </section>
  );
}

export default ProfilePage;
