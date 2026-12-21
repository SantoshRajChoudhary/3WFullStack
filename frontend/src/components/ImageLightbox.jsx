import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ImageLightbox({ src, alt = 'Post image', onClose }) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-label="Image preview">
      <button
        type="button"
        className="lightbox-close-btn"
        onClick={onClose}
        aria-label="Close image preview"
      >
        <X size={20} />
      </button>
      <img
        src={src}
        alt={alt}
        className="lightbox-img"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}
