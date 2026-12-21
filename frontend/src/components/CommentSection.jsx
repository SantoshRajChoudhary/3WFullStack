import { useRef, useState } from 'react';
import { Send } from 'lucide-react';
import CommentItem from './CommentItem';

export default function CommentSection({
  postId,
  postOwnerId,
  currentUserId,
  comments = [],
  loading = false,
  onAddComment,
  onDeleteComment,
}) {
  const inputRef = useRef(null);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setError('');
    setSubmitting(true);
    try {
      await onAddComment(postId, trimmed);
      setCommentText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReply(authorName) {
    const mention = `@${authorName} `;
    setCommentText((prev) => (prev.startsWith(mention) ? prev : `${mention}${prev}`));
    setTimeout(() => inputRef.current?.focus(), 40);
  }

  async function handleDelete(commentId) {
    if (!onDeleteComment) return;
    setError('');
    try {
      await onDeleteComment(postId, commentId);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="comment-section">
      {loading && comments.length === 0 && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8 }}>
          Loading comments...
        </p>
      )}
      {comments.length > 0 && (
        <div className="comment-list">
          {comments.map((comment, idx) => {
            const canDelete = Boolean(
              currentUserId &&
                (comment.user?._id === currentUserId || postOwnerId === currentUserId)
            );
            return (
              <CommentItem
                key={comment._id || `${comment.user?._id || 'u'}-${idx}`}
                comment={comment}
                canDelete={canDelete}
                onReply={handleReply}
                onDelete={handleDelete}
              />
            );
          })}
        </div>
      )}

      {error && <div className="alert-error">{error}</div>}

      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="comment-input"
          placeholder="Write a comment..."
          value={commentText}
          maxLength={500}
          onChange={(e) => setCommentText(e.target.value)}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '8px 14px' }}
          disabled={!commentText.trim() || submitting}
          aria-label="Submit comment"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
