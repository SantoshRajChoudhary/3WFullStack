import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Send, Smile, X } from 'lucide-react';
import { postService } from '../services/api';
import { validateImageFile } from '../utils/imageHelper';
import ProfileAvatar from './ProfileAvatar';

const QUICK_EMOJIS = ['🚀', '🔥', '👏', '💡', '🎉', '❤️', '🙌', '✨'];
const QUICK_TAGS = ['#3WSocial', '#Update', '#Showcase', '#Tech'];

export default function CreatePost({ user, onPostCreated, expandSignal = 0 }) {
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (expandSignal > 0) {
      setExpanded(true);
      setTimeout(() => textareaRef.current?.focus(), 120);
    }
  }, [expandSignal]);

  const displayName = user?.name || user?.email || 'User';
  const canSubmit = Boolean(text.trim() || imageFile) && !submitting;

  function applyImageFile(file) {
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      setExpanded(true);
      return;
    }

    setError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setExpanded(true);
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    applyImageFile(file);
  }

  function handleRemoveImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    applyImageFile(file);
  }

  function handlePaste(event) {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          applyImageFile(file);
          break;
        }
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!text.trim() && !imageFile) {
      setError('Please enter text or upload an image before posting.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      if (text.trim()) {
        formData.append('text', text.trim());
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const { post } = await postService.createPost(formData);
      setText('');
      handleRemoveImage();
      setShowEmojis(false);
      setExpanded(false);
      onPostCreated(post);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className={`card create-post-card ${isDragging ? 'dragging' : ''}`}
      aria-label="Create Post"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={handleImageChange}
      />

      {!expanded ? (
        <div className="create-post-compact-row">
          <ProfileAvatar src={user?.profileImage} name={displayName} size={40} />
          <button
            type="button"
            className="create-post-trigger"
            onClick={() => {
              setExpanded(true);
              setTimeout(() => textareaRef.current?.focus(), 60);
            }}
          >
            What&apos;s on your mind?
          </button>
          <button
            type="button"
            className="upload-trigger-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Upload an image"
          >
            <ImagePlus size={18} />
            <span>Photo</span>
          </button>
        </div>
      ) : (
        <>
          <div className="create-post-top">
            <h2 className="create-post-title">Create Post</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="create-post-badge">Public Feed</span>
              {!text.trim() && !imageFile && (
                <button
                  type="button"
                  aria-label="Collapse composer"
                  onClick={() => setExpanded(false)}
                  style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="create-post-input-row">
              <ProfileAvatar src={user?.profileImage} name={displayName} size={42} />
              <textarea
                ref={textareaRef}
                className="create-post-textarea"
                placeholder="What's on your mind? Use #hashtags or drag/paste an image"
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
                onPaste={handlePaste}
              />
            </div>

            <div className="composer-tags-row">
              {QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="composer-tag-chip"
                  onClick={() =>
                    setText((prev) =>
                      prev.includes(tag) ? prev : `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${tag} `
                    )
                  }
                >
                  + {tag}
                </button>
              ))}
            </div>

            {previewUrl && (
              <div className="preview-container">
                <img src={previewUrl} alt="Selected preview" className="preview-image" />
                <button
                  type="button"
                  className="preview-remove-btn"
                  onClick={handleRemoveImage}
                  aria-label="Remove selected image"
                  title="Remove image"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {showEmojis && (
              <div className="emoji-picker-row">
                {QUICK_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="emoji-chip"
                    onClick={() => setText((prev) => `${prev}${emoji}`)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <div className="create-post-divider" />

            <div className="create-post-footer">
              <div className="create-post-tools">
                <button
                  type="button"
                  className="upload-trigger-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={18} />
                  <span>Add Image</span>
                </button>

                <button
                  type="button"
                  className={`upload-trigger-btn ${showEmojis ? 'active' : ''}`}
                  onClick={() => setShowEmojis((prev) => !prev)}
                  aria-label="Toggle emoji picker"
                >
                  <Smile size={18} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className={`char-counter ${text.length > 1800 ? 'warn' : ''}`}>
                  {text.length}/2000
                </span>
                <button type="submit" className="btn-primary" disabled={!canSubmit}>
                  <Send size={15} />
                  <span>{submitting ? 'Posting...' : 'Post'}</span>
                </button>
              </div>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
