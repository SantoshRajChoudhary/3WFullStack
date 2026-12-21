import { MessageSquareDashed } from 'lucide-react';

export default function EmptyState({
  title = 'Nothing here yet',
  description = 'No items matched your request.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="card state-card">
      <MessageSquareDashed size={34} color="#94a3b8" style={{ margin: '0 auto' }} />
      <h3 className="state-title">{title}</h3>
      <p>{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn-outline"
          style={{ marginTop: 14 }}
          onClick={onAction}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
