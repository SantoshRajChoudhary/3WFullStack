import { memo, useState } from 'react';
import { Bookmark, Heart, MessageCircle, Pencil, Share2, Trash2 } from 'lucide-react';
import { formatRelativeTime } from '../utils/timeAgo';
import CommentSection from './CommentSection';
import ProfileAvatar from './ProfileAvatar';

function renderTextWithHashtags(text, onSelectTag) {
  const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
  return parts.map((part, index) => {
    if (/^#[a-zA-Z0-9_]+$/.test(part)) {
      return (
        <button
          key={`${part}-${index}`}
          type="button"
          className="hashtag-btn"
          onClick={() => onSelectTag?.(part)}
        >
          {part}
        </button>
      );
    }
    return part;
  });
}

const PostCard = memo(function PostCard({
  post,
  currentUser,
  isSaved = false,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onFetchComments,
  onDeleteComment,
  onUpdatePost,
  onRequestDelete,
  onOpenLikesModal,
  onOpenImage,
  onSelectAuthor,
  onSelectTag,
  onSharePost,
}) {
  const [showComments, setShowComments] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const likes = post.likes || [];
  const likeCount = typeof post.likeCount === 'number' ? post.likeCount : likes.length;
  const comments = post.comments || [];
  const commentCount =
    typeof post.commentCount === 'number' ? post.commentCount : comments.length;

  const authorName = post.user?.name || 'User';
  const authorAvatar = post.user?.profileImage || '';
  const currentUserId = currentUser?._id || currentUser?.id;

  const isLiked =
    typeof post.isLiked === 'boolean'
      ? post.isLiked
      : Boolean(currentUserId && likes.some((u) => (u._id || u) === currentUserId));

  const isOwner = Boolean(currentUserId && post.user?._id === currentUserId);

  async function handleToggleComments() {
    const nextOpen = !showComments;
    setShowComments(nextOpen);

    if (nextOpen && onFetchComments) {
      setLoadingComments(true);
      try {
        await onFetchComments(post._id);
      } catch {
        // Keep cached comments if refresh fails
      } finally {
        setLoadingComments(false);
      }
    }
  }

  async function handleSaveEdit(event) {
    event.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed && !post.image) {
      setEditError('Post text cannot be empty when there is no image.');
      return;
    }

    setEditError('');
    setSavingEdit(true);
    try {
      await onUpdatePost(post._id, trimmed);
      setIsEditing(false);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <article className="card post-card">
      <div className="post-card-header">
        <button
          type="button"
          className="post-author-btn"
          onClick={() => post.user?._id && onSelectAuthor?.(post.user)}
          title={`View posts by ${authorName}`}
        >
          <ProfileAvatar src={authorAvatar} name={authorName} size={42} />
          <div>
            <div className="post-author-name">
              {authorName}
              {isOwner && <span className="post-owner-pill">You</span>}
            </div>
            <div className="post-author-meta">{formatRelativeTime(post.createdAt)}</div>
          </div>
        </button>

        <div className="post-owner-actions">
          <button
            type="button"
            className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
            onClick={() => onToggleSave?.(post._id)}
            title={isSaved ? 'Remove bookmark' : 'Save post'}
            aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
          >
            <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>

          {isOwner && (
            <>
              <button
                type="button"
                className="post-edit-btn"
                onClick={() => {
                  setEditText(post.text || '');
                  setEditError('');
                  setIsEditing((prev) => !prev);
                }}
                title="Edit post"
                aria-label="Edit post"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                className="post-delete-btn"
                onClick={() => onRequestDelete(post)}
                title="Delete post"
                aria-label="Delete post"
              >
                <Trash2 size={17} />
              </button>
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <form className="post-edit-box" onSubmit={handleSaveEdit}>
          {editError && <div className="alert-error">{editError}</div>}
          <textarea
            className="post-edit-textarea"
            value={editText}
            maxLength={2000}
            onChange={(e) => setEditText(e.target.value)}
            placeholder="Update your post text..."
          />
          <div className="post-edit-actions">
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              onClick={() => setIsEditing(false)}
              disabled={savingEdit}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              disabled={savingEdit}
            >
              {savingEdit ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      ) : (
        post.text && (
          <p className="post-text">
            {renderTextWithHashtags(post.text, onSelectTag)}
          </p>
        )
      )}

      {post.image && (
        <div
          className="post-image-wrap"
          onClick={() => onOpenImage(post.image, `Shared by ${authorName}`)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onOpenImage(post.image, `Shared by ${authorName}`);
            }
          }}
        >
          <img
            src={post.image}
            alt={`Shared by ${authorName}`}
            className="post-image"
            loading="lazy"
          />
        </div>
      )}

      <div className="post-counts-bar">
        {likeCount > 0 ? (
          <button
            type="button"
            style={{ color: 'inherit', fontSize: 'inherit' }}
            onClick={() => onOpenLikesModal(likes)}
          >
            <strong>{likeCount}</strong> {likeCount === 1 ? 'like' : 'likes'}
            {likes[0]?.name
              ? ` (${likes[0].name}${likeCount > 1 ? ` +${likeCount - 1}` : ''})`
              : ''}
          </button>
        ) : (
          <span>0 likes</span>
        )}

        <button
          type="button"
          style={{ color: 'inherit', fontSize: 'inherit' }}
          onClick={handleToggleComments}
        >
          <strong>{commentCount}</strong> {commentCount === 1 ? 'comment' : 'comments'}
        </button>
      </div>

      <div className="post-actions post-actions-three">
        <button
          type="button"
          className={`post-action-btn ${isLiked ? 'liked' : ''}`}
          onClick={() => onToggleLike(post._id)}
        >
          <Heart size={18} fill={isLiked ? 'currentColor' : 'none'} />
          <span>Like ({likeCount})</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={handleToggleComments}
        >
          <MessageCircle size={18} />
          <span>Comment ({commentCount})</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={() => onSharePost?.(post)}
        >
          <Share2 size={17} />
          <span>Share</span>
        </button>
      </div>

      {showComments && (
        <CommentSection
          postId={post._id}
          postOwnerId={post.user?._id}
          currentUserId={currentUserId}
          comments={comments}
          loading={loadingComments}
          onAddComment={onAddComment}
          onDeleteComment={onDeleteComment}
        />
      )}
    </article>
  );
});

export default PostCard;
