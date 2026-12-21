import { X } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';

export default function LikesModal({ users = [], onClose }) {
  return (
    <div
      className="modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 60,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{ width: '100%', maxWidth: 400, padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            Liked By ({users.length})
          </h2>
          <button type="button" onClick={onClose} aria-label="Close likes modal">
            <X size={20} color="#64748b" />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxHeight: 280,
            overflowY: 'auto',
          }}
        >
          {users.map((liker, index) => {
            const name = typeof liker === 'string' ? liker : liker?.name || 'User';
            const avatar = typeof liker === 'object' ? liker?.profileImage || '' : '';
            const key = typeof liker === 'object' && liker?._id ? liker._id : `${name}-${index}`;

            return (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'var(--bg-input)',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                <ProfileAvatar src={avatar} name={name} size={32} />
                <span>{name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
