// Ảnh hiện to nhất 88px; 320px đủ nét cho màn hình có mật độ điểm ảnh gấp 3.
const MAX_SIZE = 320;

/** Loại file chọn được ở ô chọn ảnh đại diện. */
export const AVATAR_TYPES = 'image/jpeg,image/png,image/webp';
export const MAX_ZOOM = 4;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Đọc file thành ảnh để xem và cắt; không phải ảnh thì Promise lỗi. Dùng xong gọi releaseImage. */
export async function readImage(file) {
  const element = new Image();
  element.src = URL.createObjectURL(file);
  try {
    await element.decode();
  } catch (error) {
    URL.revokeObjectURL(element.src);
    throw error;
  }
  return { element, url: element.src, width: element.naturalWidth, height: element.naturalHeight };
}

export function releaseImage(image) {
  URL.revokeObjectURL(image.url);
}

/** Cạnh của ô vuông được lấy, tính bằng điểm ảnh của ảnh gốc: phóng to càng nhiều thì ô càng nhỏ. */
export function cropSide({ width, height }, { zoom }) {
  return Math.min(width, height) / zoom;
}

/**
 * Ô cắt { zoom, x, y }, x và y là tâm ô trên ảnh gốc. Giữ ô luôn nằm trọn trong ảnh, nên khung cắt không
 * bao giờ hở nền.
 */
export function limitCrop(image, crop) {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const half = cropSide(image, { zoom }) / 2;
  return {
    zoom,
    x: clamp(crop.x, half, image.width - half),
    y: clamp(crop.y, half, image.height - half),
  };
}

/** Ô cắt lúc mới mở: phần vuông lớn nhất ở giữa ảnh. */
export function centerCrop({ width, height }) {
  return { zoom: 1, x: width / 2, y: height / 2 };
}

/**
 * Cắt theo ô đã chọn, thu nhỏ (không phóng to) và xuất JPEG: ảnh điện thoại vài MB còn vài chục KB, thông
 * tin kèm theo ảnh (vị trí chụp...) bị bỏ.
 */
export function exportAvatar(image, crop) {
  const side = cropSide(image, crop);
  const size = Math.round(Math.min(side, MAX_SIZE));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  // JPEG không có nền trong suốt: không tô trắng trước thì phần trong suốt thành màu đen.
  context.fillStyle = 'white';
  context.fillRect(0, 0, size, size);
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    image.element,
    crop.x - side / 2,
    crop.y - side / 2,
    side,
    side,
    0,
    0,
    size,
    size
  );
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))),
      'image/jpeg',
      0.88
    );
  });
}
