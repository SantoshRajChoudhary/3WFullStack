import { Camera } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';

export default function MomentsStrip({ posts = [], onOpenImage }) {
  const photoPosts = posts.filter((p) => Boolean(p.image)).slice(0, 8);
  if (photoPosts.length === 0) return null;

  return (
    <section className="card moments-card" aria-label="Recent photo moments">
      <div className="moments-header">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Camera size={14} color="var(--primary)" />
          <span>Recent Photo Moments</span>
        </span>
        <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
          {photoPosts.length} shared
        </span>
      </div>

      <div className="moments-strip">
        {photoPosts.map((post) => {
          const authorName = post.user?.name || 'Member';
          return (
            <button
              key={post._id}
              type="button"
              className="moment-tile"
              onClick={() => onOpenImage(post.image, `Shared by ${authorName}`)}
              title={`View photo by ${authorName}`}
            >
              <img
                src={post.image}
                alt={`Moment by ${authorName}`}
                className="moment-tile-img"
                loading="lazy"
              />
              <div className="moment-tile-avatar">
                <ProfileAvatar
                  src={post.user?.profileImage}
                  name={authorName}
                  size={24}
                  ring
                />
              </div>
              <div className="moment-tile-overlay">{authorName}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
