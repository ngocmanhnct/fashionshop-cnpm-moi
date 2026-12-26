import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  centerCrop,
  cropSide,
  exportAvatar,
  limitCrop,
  readImage,
} from '../../src/services/avatarImage';

const PHOTO = { width: 4000, height: 3000 };

describe('ô cắt ảnh', () => {
  it('lúc đầu là phần vuông lớn nhất ở giữa', () => {
    expect(centerCrop(PHOTO)).toEqual({ zoom: 1, x: 2000, y: 1500 });
    expect(cropSide(PHOTO, { zoom: 1 })).toBe(3000);
    expect(cropSide(PHOTO, { zoom: 2 })).toBe(1500);
  });

  it('không ra ngoài ảnh, không phóng quá mức', () => {
    expect(limitCrop(PHOTO, { zoom: 1, x: -50, y: 9999 })).toEqual({ zoom: 1, x: 1500, y: 1500 });
    expect(limitCrop(PHOTO, { zoom: 2, x: 3900, y: 10 })).toEqual({ zoom: 2, x: 3250, y: 750 });
    expect(limitCrop(PHOTO, { zoom: 0.2, x: 2000, y: 1500 }).zoom).toBe(1);
    expect(limitCrop(PHOTO, { zoom: 99, x: 2000, y: 1500 }).zoom).toBe(4);
  });
});

// jsdom không giải mã ảnh, không vẽ được canvas: giả phần trình duyệt, chỉ kiểm tra cách gọi.
describe('đọc và xuất ảnh', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
    delete HTMLImageElement.prototype.decode;
  });

  it('file không phải ảnh thì báo lỗi và giải phóng bộ nhớ', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    HTMLImageElement.prototype.decode = vi.fn().mockRejectedValue(new Error('hỏng'));
    await expect(readImage(new File(['x'], 'a.png'))).rejects.toThrow('hỏng');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
  });

  it('vẽ đúng ô đã chọn lên nền trắng, xuất JPEG; ảnh nhỏ thì không phóng to', async () => {
    const context = { fillRect: vi.fn(), drawImage: vi.fn() };
    const blob = new Blob(['x'], { type: 'image/jpeg' });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) =>
      done(type === 'image/jpeg' ? blob : null)
    );
    const element = {};
    expect(await exportAvatar({ ...PHOTO, element }, { zoom: 2, x: 1000, y: 900 })).toBe(blob);
    expect(context.fillStyle).toBe('white');
    expect(context.drawImage).toHaveBeenLastCalledWith(
      element,
      250,
      150,
      1500,
      1500,
      0,
      0,
      320,
      320
    );
    await exportAvatar({ width: 100, height: 80, element }, { zoom: 1, x: 50, y: 40 });
    expect(context.drawImage).toHaveBeenLastCalledWith(element, 10, 0, 80, 80, 0, 0, 80, 80);
  });

  it('không xuất được thì báo lỗi', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillRect: vi.fn(),
      drawImage: vi.fn(),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(null));
    await expect(exportAvatar({ ...PHOTO, element: {} }, centerCrop(PHOTO))).rejects.toThrow();
  });
});
