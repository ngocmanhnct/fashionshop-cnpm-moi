import { useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import { removeAvatar, uploadAvatar } from '../services/authApi';
import { AVATAR_TYPES, readImage, releaseImage } from '../services/avatarImage';
import { getErrorMessage } from '../services/errorMessage';
import AvatarCropDialog from './AvatarCropDialog';
import Icon from './Icon';

/** Nút đổi, gỡ ảnh đại diện của tài khoản đang đăng nhập; chọn ảnh xong thì mở hộp cắt ảnh. */
function AvatarActions() {
  const { user, updateUser } = useAuth();
  const showToast = useToast();
  const inputRef = useRef(null);
  const changeRef = useRef(null);
  const [image, setImage] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (event) => {
    const [file] = event.target.files;
    // Xóa lựa chọn để chọn lại đúng file đó vẫn có sự kiện change.
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      setImage(await readImage(file));
    } catch {
      setError(t('profile.avatarUnreadable'));
    }
  };

  const closeCrop = () => {
    releaseImage(image);
    setImage(null);
  };

  const handleSave = async (blob) => {
    updateUser(await uploadAvatar(blob));
    showToast(t('profile.avatarSaved'));
    closeCrop();
  };

  // Đang gỡ thì chỉ bỏ qua lượt bấm, không khóa nút: nút bị khóa làm mất con trỏ bàn phím.
  const handleChoose = () => {
    if (!removing) inputRef.current.click();
  };

  const handleRemove = async () => {
    if (removing) return;
    // Nút Gỡ ảnh sắp mất: đưa con trỏ bàn phím sang nút bên cạnh.
    changeRef.current.focus();
    setError('');
    setRemoving(true);
    try {
      updateUser(await removeAvatar());
      showToast(t('profile.avatarRemoved'));
    } catch (err) {
      setError(getErrorMessage(err, t('profile.avatarRemoveError')));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="avatar-actions">
      <input
        type="file"
        accept={AVATAR_TYPES}
        aria-label={t('profile.avatarChoose')}
        onChange={handleFile}
        ref={inputRef}
        hidden
      />
      <button
        type="button"
        className="btn btn-ghost"
        aria-disabled={removing}
        onClick={handleChoose}
        ref={changeRef}
      >
        <Icon name="pencil" size={16} />
        {t('profile.avatarChange')}
      </button>
      {user.avatarUrl && (
        <button
          type="button"
          className="btn btn-ghost"
          aria-disabled={removing}
          onClick={handleRemove}
        >
          <Icon name="trash" size={16} />
          {t('profile.avatarRemove')}
        </button>
      )}
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {image && <AvatarCropDialog image={image} onSave={handleSave} onClose={closeCrop} />}
    </div>
  );
}

export default AvatarActions;
