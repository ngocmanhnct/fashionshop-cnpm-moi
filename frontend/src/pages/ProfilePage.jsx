import { useState } from 'react';
import { Link } from 'react-router';
import AuthField from '../components/AuthField';
import Avatar from '../components/Avatar';
import AvatarActions from '../components/AvatarActions';
import BirthdateField from '../components/BirthdateField';
import GenderField from '../components/GenderField';
import Icon from '../components/Icon';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { changePassword, updateProfile } from '../services/authApi';
import { getErrorMessage, getFieldErrors } from '../services/errorMessage';
import {
  birthdateError,
  birthdateFromIso,
  birthdateToIso,
  GENDERS,
  passwordError,
} from '../services/registerForm';

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

/**
 * Trang /profile (chức năng 21): xem thông tin, bấm "Chỉnh sửa thông tin" để sửa họ tên, giới tính,
 * ngày sinh; đổi ảnh đại diện ở đầu thẻ, đổi mật khẩu ở khối bên cạnh. Email không đổi được.
 */
function ProfilePage() {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  return (
    <div className="profile-page">
      <header className="profile-heading">
        <h1>Hồ sơ cá nhân</h1>
        <p>Quản lý thông tin tài khoản và bảo mật của bạn</p>
      </header>
      <div className="profile-grid">
        <section className="profile-card" aria-labelledby="ho-so-thong-tin">
          <div className="profile-who">
            <Avatar name={user.fullName} url={user.avatarUrl} />
            <div>
              <strong>{user.fullName}</strong>
              <span className="muted">{user.email}</span>
              <AvatarActions />
            </div>
          </div>
          <h2 id="ho-so-thong-tin">
            <Icon name="user" size={22} />
            Thông tin chi tiết
          </h2>
          {editing ? (
            <ProfileForm user={user} onClose={() => setEditing(false)} />
          ) : (
            <ProfileInfo user={user} onEdit={() => setEditing(true)} />
          )}
        </section>
        <PasswordForm />
      </div>
      <aside className="profile-tip">
        <Icon name="shield" size={36} />
        <div>
          <strong>Bảo mật tài khoản của bạn</strong>
          <p>Sử dụng mật khẩu mạnh và không chia sẻ thông tin tài khoản cho người khác.</p>
        </div>
      </aside>
    </div>
  );
}

function ProfileInfo({ user, onEdit }) {
  const rows = [
    ['Họ và tên', user.fullName],
    ['Ngày sinh', birthdateFromIso(user.birthdate)],
    ['Giới tính', GENDERS.find((gender) => gender.value === user.gender)?.label],
    ['Email đăng nhập', user.email],
  ];
  return (
    <>
      <dl className="profile-info">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={value ? undefined : 'is-empty'}>{value || 'Chưa cập nhật'}</dd>
          </div>
        ))}
      </dl>
      <div className="profile-actions">
        <button type="button" className="btn btn-ghost" onClick={onEdit}>
          <Icon name="pencil" size={18} />
          Chỉnh sửa thông tin
        </button>
      </div>
    </>
  );
}

function ProfileForm({ user, onClose }) {
  const { updateUser } = useAuth();
  const showToast = useToast();
  const [form, setForm] = useState({
    fullName: user.fullName,
    gender: user.gender ?? '',
    birthdate: birthdateFromIso(user.birthdate),
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [birthdateDone, setBirthdateDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const setField = (field, value) => {
    setForm({ ...form, [field]: value });
    setFieldErrors({ ...fieldErrors, [field]: undefined });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setBirthdateDone(true);
    if (birthdateError(form.birthdate, true)) return;
    setSaving(true);
    try {
      const account = await updateProfile({
        fullName: form.fullName.trim(),
        gender: form.gender || null,
        birthdate: birthdateToIso(form.birthdate),
      });
      updateUser(account);
      showToast('Đã lưu hồ sơ');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Không lưu được hồ sơ'));
      setFieldErrors(getFieldErrors(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <AuthField
        icon="user"
        label="Họ và tên"
        error={fieldErrors.fullName}
        value={form.fullName}
        onChange={(e) => setField('fullName', e.target.value)}
        autoComplete="name"
        autoFocus
      />
      <BirthdateField
        label="Ngày sinh (không bắt buộc)"
        error={birthdateError(form.birthdate, birthdateDone) || fieldErrors.birthdate}
        value={form.birthdate}
        onChange={(value) => setField('birthdate', value)}
        onFocus={() => setBirthdateDone(false)}
        onBlur={() => setBirthdateDone(true)}
      />
      <GenderField
        value={form.gender}
        onChange={(value) => setField('gender', value)}
        error={fieldErrors.gender}
      />
      {error && <p className="alert alert-error">{error}</p>}
      <div className="profile-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
          Hủy
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
        </button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const showToast = useToast();
  const [form, setForm] = useState(EMPTY_PASSWORDS);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Lỗi thấy được ngay khi gõ, giống form đăng ký.
  const liveErrors = {
    newPassword: passwordError(form.newPassword),
    confirmPassword:
      form.confirmPassword && form.confirmPassword !== form.newPassword
        ? 'Mật khẩu nhập lại không khớp'
        : '',
  };

  const fieldProps = (field) => ({
    icon: 'lock',
    type: 'password',
    value: form[field],
    error: liveErrors[field] || fieldErrors[field],
    onChange: (e) => {
      setForm({ ...form, [field]: e.target.value });
      setFieldErrors({ ...fieldErrors, [field]: undefined });
    },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.newPassword !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Mật khẩu nhập lại không khớp' });
      return;
    }
    setFieldErrors({});
    if (liveErrors.newPassword) return;
    setSaving(true);
    try {
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_PASSWORDS);
      showToast('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.');
    } catch (err) {
      setError(getErrorMessage(err, 'Không đổi được mật khẩu'));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="profile-card" aria-labelledby="ho-so-mat-khau">
      <h2 id="ho-so-mat-khau">
        <Icon name="lock" size={22} />
        Đổi mật khẩu
      </h2>
      <p className="profile-hint">Từ 8 ký tự, có ít nhất 1 chữ cái và 1 chữ số.</p>
      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          label="Mật khẩu hiện tại"
          autoComplete="current-password"
          {...fieldProps('currentPassword')}
        />
        <AuthField
          label="Mật khẩu mới"
          autoComplete="new-password"
          {...fieldProps('newPassword')}
        />
        <AuthField
          label="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          {...fieldProps('confirmPassword')}
        />
        {error && <p className="alert alert-error">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
          {saving ? 'Đang đổi...' : 'Đổi mật khẩu'}
        </button>
        <p className="profile-forgot">
          Quên mật khẩu hiện tại? <Link to="/forgot-password">Lấy lại qua email</Link>
        </p>
      </form>
    </section>
  );
}

export default ProfilePage;
