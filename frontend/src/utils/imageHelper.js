const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

/**
 * Validates that a selected image matches Multer/Cloudinary backend rules.
 */
export function validateImageFile(file) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_TYPES.has(file.type)) {
    return 'Only JPEG, PNG, WEBP, and GIF image files are allowed.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must not exceed 5 MB.';
  }
  return null;
}
