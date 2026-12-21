import { useEffect, useRef, useState } from 'react';
import { Camera, Save, Trash2, X } from 'lucide-react';
import { validateImageFile } from '../utils/imageHelper';
import ProfileAvatar from './ProfileAvatar';

export default function ProfileModal({
  user,
  stats = { myPoints: 0, myPostsCount: 0, myLikesReceived: 0 },
  onSave,
  onClose,
}) {
  const fileInputRef = useRef(null);
  const [name, setName] = useState(user?.name || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(user?.profileImage || '');
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setRemoveImage(false);
  }

  function handleRemovePhoto() {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setRemoveImage(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', trimmed);
      if (selectedFile) {
        formData.append('profileImage', selectedFile);
      } else if (removeImage) {
        formData.append('removeImage', 'true');
      }

      await onSave(formData);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="card"
        style={{ width: '100%', maxWidth: 430, padding: 24 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <h2 style={{ fontSize: '1.18rem', fontWeight: 800 }}>My Profile</h2>
          <button type="button" onClick={onClose} aria-label="Close profile modal">
            <X size={20} color="#64748b" />
          </button>
        </div>

        <div
          className="sidebar-stats-row"
          style={{ gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', marginBottom: 16 }}
        >
          <div className="sidebar-stat-box">
            <div className="sidebar-stat-value">{stats.myPoints} ⭐</div>
            <div className="sidebar-stat-label">Points</div>
          </div>
          <div className="sidebar-stat-box">
            <div className="sidebar-stat-value">{stats.myPostsCount}</div>
            <div className="sidebar-stat-label">Posts</div>
          </div>
          <div className="sidebar-stat-box">
            <div className="sidebar-stat-value">{stats.myLikesReceived}</div>
            <div className="sidebar-stat-label">Likes</div>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <span className="form-label">Profile Photo</span>
            <div className="avatar-upload-row">
              <ProfileAvatar src={previewUrl} name={name || 'User'} size={54} ring />
              <div className="avatar-upload-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={handleFileSelect}
                />
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera size={15} />
                  <span>Change Photo</span>
                </button>
                {previewUrl && (
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '7px 12px', fontSize: '0.82rem', color: 'var(--danger)' }}
                    onClick={handleRemovePhoto}
                  >
                    <Trash2 size={15} />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profile-name">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={60}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profile-email">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              className="form-input"
              value={user?.email || ''}
              disabled
              style={{ opacity: 0.7, cursor: 'not-allowed' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button
              type="button"
              className="btn-outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
