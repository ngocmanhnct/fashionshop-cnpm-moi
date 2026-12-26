import { useState } from 'react';
import { avatarSrc } from '../services/avatarUrl';
import { nameInitial } from '../services/format';

/**
 * Ảnh đại diện hình tròn; chưa đặt ảnh hoặc ảnh không tải được thì hiện chữ cái đầu của tên. url là
 * avatarUrl backend trả về. Luôn đi kèm tên hiện bằng chữ nên trình đọc màn hình bỏ qua.
 */
function Avatar({ name, url, className = '' }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
  return (
    <span className={`account-avatar ${className}`.trim()} aria-hidden="true">
      {url && url !== brokenUrl ? (
        <img src={avatarSrc(url)} alt="" onError={() => setBrokenUrl(url)} />
      ) : (
        nameInitial(name)
      )}
    </span>
  );
}

export default Avatar;
