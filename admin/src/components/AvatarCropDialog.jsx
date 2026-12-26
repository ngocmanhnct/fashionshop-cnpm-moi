import { useId, useRef, useState } from 'react';
import { t } from '../i18n';
import { centerCrop, cropSide, exportAvatar, limitCrop, MAX_ZOOM } from '../services/avatarImage';
import { getErrorMessage } from '../services/errorMessage';
import Modal from './Modal';

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * Hộp cắt ảnh đại diện: kéo ảnh (hoặc phím mũi tên) để dời, thanh trượt để phóng to; phần trong vòng tròn
 * là phần sẽ hiện. onSave nhận Blob ảnh đã cắt; lỗi thì báo trong hộp, ô cắt giữ nguyên để lưu lại.
 */
function AvatarCropDialog({ image, onSave, onClose }) {
  const titleId = useId();
  const hintId = useId();
  const frameRef = useRef(null);
  // Vị trí con trỏ lần trước của lượt kéo đang diễn ra, null khi không kéo.
  const dragRef = useRef(null);
  const [crop, setCrop] = useState(() => centerCrop(image));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const side = cropSide(image, crop);

  const update = (change) => setCrop((prev) => limitCrop(image, { ...prev, ...change(prev) }));
  const close = () => {
    if (!saving) onClose();
  };

  const handlePointerDown = (event) => {
    // Ngón tay thứ 2 chạm vào thì bỏ qua, không thì ảnh nhảy qua lại giữa 2 ngón.
    if (dragRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const handlePointerMove = (event) => {
    const last = dragRef.current;
    if (last?.id !== event.pointerId) return;
    const scale = side / frameRef.current.getBoundingClientRect().width;
    const dx = (event.clientX - last.x) * scale;
    const dy = (event.clientY - last.y) * scale;
    dragRef.current = { id: last.id, x: event.clientX, y: event.clientY };
    // Kéo ảnh sang phải là ô cắt dời sang trái.
    update((prev) => ({ x: prev.x - dx, y: prev.y - dy }));
  };
  const handlePointerEnd = (event) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  };
  const handleKeyDown = (event) => {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = side / 20;
    update((prev) => ({ x: prev.x - arrow[0] * step, y: prev.y - arrow[1] * step }));
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      await onSave(await exportAvatar(image, crop));
    } catch (err) {
      setError(getErrorMessage(err, t('profile.avatarSaveError')));
      setSaving(false);
    }
  };

  return (
    <Modal
      className="avatar-crop"
      aria-labelledby={titleId}
      initialFocusRef={frameRef}
      onClose={close}
    >
      <h2 id={titleId}>{t('profile.avatarCrop')}</h2>
      <p id={hintId} className="muted small">
        {t('profile.avatarCropHint')}
      </p>
      <div
        className="avatar-crop-frame"
        role="group"
        aria-label={t('profile.avatarCropFrame')}
        aria-describedby={hintId}
        tabIndex={0}
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
      >
        <img
          src={image.url}
          alt=""
          draggable={false}
          style={{
            width: `${(image.width / side) * 100}%`,
            height: `${(image.height / side) * 100}%`,
            left: `${(0.5 - crop.x / side) * 100}%`,
            top: `${(0.5 - crop.y / side) * 100}%`,
          }}
        />
      </div>
      <label className="avatar-crop-zoom">
        {t('profile.avatarZoom')}
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => {
            const zoom = Number(event.target.value);
            update(() => ({ zoom }));
          }}
        />
      </label>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      <div className="confirm-actions">
        <button type="button" className="btn btn-ghost" onClick={close} disabled={saving}>
          {t('common.cancel')}
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? t('common.saving') : t('profile.avatarSave')}
        </button>
      </div>
    </Modal>
  );
}

export default AvatarCropDialog;
