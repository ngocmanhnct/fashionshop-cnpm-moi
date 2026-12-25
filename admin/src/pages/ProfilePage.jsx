import { useState } from 'react';
import { Trans } from 'react-i18next';
import FormField from '../components/FormField';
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
        <h1>{t('profile.title')}</h1>
      </div>
      <div className="profile-forms">
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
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
      <h2 id="ho-so-thong-tin">{t('profile.info')}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <p className="profile-email">
          <span className="field-label">{t('profile.email')}</span>
          <strong>{user.email}</strong>
        </p>
        <FormField label={t('profile.fullName')} error={status.fieldErrors.fullName}>
          <input value={form.fullName} onChange={update('fullName')} autoComplete="name" />
        </FormField>
        <div className="field-row">
          <FormField label={t('profile.gender')} error={status.fieldErrors.gender}>
            <select value={form.gender} onChange={update('gender')}>
              <option value="">{t('profile.noGender')}</option>
              <option value="MALE">{t('customer.gender.MALE')}</option>
              <option value="FEMALE">{t('customer.gender.FEMALE')}</option>
              <option value="OTHER">{t('customer.gender.OTHER')}</option>
            </select>
          </FormField>
          <FormField label={t('profile.birthdate')} error={status.fieldErrors.birthdate}>
            <input type="date" value={form.birthdate} onChange={update('birthdate')} />
          </FormField>
        </div>
        {status.error && <p className="alert alert-error">{status.error}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? t('common.saving') : t('profile.save')}
        </button>
      </form>
    </section>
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
      <h2 id="ho-so-mat-khau">{t('profile.changePassword')}</h2>
      <form onSubmit={handleSubmit} noValidate>
        <FormField label={t('profile.currentPassword')} error={status.fieldErrors.currentPassword}>
          <input
            type="password"
            value={form.currentPassword}
            onChange={update('currentPassword')}
            autoComplete="current-password"
          />
        </FormField>
        <FormField label={t('profile.newPassword')} error={status.fieldErrors.newPassword}>
          <input
            type="password"
            value={form.newPassword}
            onChange={update('newPassword')}
            autoComplete="new-password"
          />
        </FormField>
        <FormField label={t('profile.confirmPassword')} error={status.fieldErrors.confirmPassword}>
          <input
            type="password"
            value={form.confirmPassword}
            onChange={update('confirmPassword')}
            autoComplete="new-password"
          />
        </FormField>
        {status.error && <p className="alert alert-error">{status.error}</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? t('profile.changing') : t('profile.changePassword')}
        </button>
        <p className="muted small">
          <Trans
            i18nKey="profile.forgot"
            components={{ a: <a href={shopUrl('/forgot-password')} /> }}
          />
        </p>
      </form>
    </section>
  );
}

export default ProfilePage;
