import { Award, Bookmark, Camera, Flame, Globe, Heart, MessageCircle, Settings2, User } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';

const FEED_NAV_ITEMS = [
  { id: 'all', label: 'All Posts', icon: Globe },
  { id: 'forYou', label: 'For You', icon: Flame },
  { id: 'photos', label: 'With Photos', icon: Camera },
  { id: 'mostLiked', label: 'Most Liked', icon: Heart },
  { id: 'mostCommented', label: 'Most Commented', icon: MessageCircle },
];

function getRankTier(points) {
  if (points >= 100) return { label: 'Platinum Member', className: 'platinum' };
  if (points >= 50) return { label: 'Gold Member', className: 'gold' };
  if (points >= 20) return { label: 'Silver Member', className: 'silver' };
  return { label: 'Rising Creator', className: 'starter' };
}

export default function Sidebar({
  user,
  myPoints = 0,
  myPostsCount = 0,
  savedCount = 0,
  activeTab,
  showMyPosts,
  showSavedOnly,
  selectedAuthor,
  onSelectTab,
  onToggleMyPosts,
  onToggleSavedOnly,
  onSelectAuthor,
  onOpenProfile,
}) {
  const displayName = user?.name || user?.email || 'Member';
  const tier = getRankTier(myPoints);

  return (
    <aside className="sidebar" aria-label="Feed navigation sidebar">
      <div className="card sidebar-profile-card">
        <div className="sidebar-cover" />
        <div className="sidebar-profile-avatar">
          <ProfileAvatar src={user?.profileImage} name={displayName} size={64} ring />
        </div>
        <div className="sidebar-profile-name">{displayName}</div>
        <div className="sidebar-profile-handle">{user?.email}</div>

        <div className={`rank-badge ${tier.className}`}>
          <Award size={13} />
          <span>{tier.label}</span>
        </div>

        <div className="sidebar-stats-row">
          <div className="sidebar-stat-box">
            <div className="sidebar-stat-value">{myPoints} ⭐</div>
            <div className="sidebar-stat-label">Social Pts</div>
          </div>
          <div className="sidebar-stat-box">
            <div className="sidebar-stat-value">{myPostsCount}</div>
            <div className="sidebar-stat-label">Posts</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn-outline"
            style={{ width: '100%' }}
            onClick={() => onToggleMyPosts(!showMyPosts)}
          >
            <User size={15} />
            <span>{showMyPosts ? 'View All Posts' : 'View My Posts'}</span>
          </button>
          <button
            type="button"
            className="btn-outline"
            style={{ width: '100%' }}
            onClick={() => onOpenProfile?.()}
          >
            <Settings2 size={15} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      <div className="card sidebar-nav-card">
        <div className="sidebar-nav-title">Feed Views</div>
        {FEED_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            !showMyPosts && !showSavedOnly && !selectedAuthor && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                onSelectAuthor(null);
                onToggleMyPosts(false);
                onToggleSavedOnly(false);
                onSelectTab(item.id);
              }}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={`sidebar-nav-btn ${showSavedOnly ? 'active' : ''}`}
          onClick={() => {
            onSelectAuthor(null);
            onToggleMyPosts(false);
            onToggleSavedOnly(!showSavedOnly);
          }}
        >
          <Bookmark size={17} />
          <span>Saved ({savedCount})</span>
        </button>
      </div>
    </aside>
  );
}
