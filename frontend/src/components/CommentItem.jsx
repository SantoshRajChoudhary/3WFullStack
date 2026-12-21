import { memo } from 'react';
import { CornerUpLeft, Trash2 } from 'lucide-react';
import { formatRelativeTime } from '../utils/timeAgo';
import ProfileAvatar from './ProfileAvatar';

const CommentItem = memo(function CommentItem({
  comment,
  canDelete = false,
  onReply,
  onDelete,
}) {
  const commenterName = comment.user?.name || 'User';
  const commenterAvatar = comment.user?.profileImage || '';

  return (
    <div className="comment-item">
      <ProfileAvatar src={commenterAvatar} name={commenterName} size={32} />
      <div className="comment-bubble">
        <div className="comment-bubble-top">
          <span className="comment-author">{commenterName}</span>
          <span className="comment-time">{formatRelativeTime(comment.createdAt)}</span>
        </div>
        <p className="comment-text">{comment.text}</p>
        <div className="comment-actions-bar">
          {onReply && (
            <button
              type="button"
              className="comment-mini-btn"
              onClick={() => onReply(commenterName)}
            >
              <CornerUpLeft size={12} />
              <span>Reply</span>
            </button>
          )}
          {canDelete && onDelete && (
            <button
              type="button"
              className="comment-mini-btn danger"
              onClick={() => onDelete(comment._id)}
            >
              <Trash2 size={12} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

export default CommentItem;
