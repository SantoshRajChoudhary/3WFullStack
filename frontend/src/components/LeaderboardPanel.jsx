import { Hash, Sparkles, Trophy } from 'lucide-react';
import ProfileAvatar from './ProfileAvatar';

export default function LeaderboardPanel({
  topContributors = [],
  trendingTags = [],
  activeSearch = '',
  selectedAuthor,
  onSelectAuthor,
  onSelectTag,
}) {
  return (
    <aside className="right-rail" aria-label="Community leaderboard and trending topics">
      <div className="card sidebar-nav-card">
        <div
          className="sidebar-nav-title"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Trophy size={14} color="#f59e0b" />
          <span>Top Active Users</span>
        </div>

        {topContributors.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '8px 10px' }}>
            Publish posts to climb the community leaderboard!
          </p>
        ) : (
          topContributors.map((person, index) => {
            const rank = index + 1;
            const isSelected = selectedAuthor?._id === person._id;
            return (
              <button
                key={person._id}
                type="button"
                className="contributor-row"
                style={isSelected ? { background: 'var(--primary-soft)' } : undefined}
                onClick={() => onSelectAuthor(person)}
                title={`View posts by ${person.name}`}
              >
                <div className="contributor-info">
                  <span className={`contributor-rank rank-${rank}`}>{rank}</span>
                  <ProfileAvatar src={person.profileImage} name={person.name} size={30} />
                  <span className="contributor-name">{person.name}</span>
                </div>
                <span className="contributor-pts">{person.points} ⭐</span>
              </button>
            );
          })
        )}
      </div>

      <div className="card sidebar-nav-card">
        <div
          className="sidebar-nav-title"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Hash size={14} color="var(--primary)" />
          <span>Trending Topics</span>
        </div>
        <div className="tag-cloud">
          {trendingTags.map((item) => {
            const isActive = activeSearch.toLowerCase() === item.tag.toLowerCase();
            return (
              <button
                key={item.tag}
                type="button"
                className={`tag-pill ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTag(isActive ? '' : item.tag)}
              >
                <span>{item.tag}</span>
                {item.count > 0 && (
                  <span style={{ opacity: 0.65, fontSize: '0.72rem' }}>{item.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card sidebar-nav-card">
        <div
          className="sidebar-nav-title"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Sparkles size={14} color="var(--primary)" />
          <span>Earn Social Points</span>
        </div>
        <div className="points-guide-list">
          <div className="points-guide-row">
            <span>Publish a post</span>
            <span className="points-guide-badge">+10 ⭐</span>
          </div>
          <div className="points-guide-row">
            <span>Receive a like</span>
            <span className="points-guide-badge">+2 ⭐</span>
          </div>
          <div className="points-guide-row">
            <span>Receive a comment</span>
            <span className="points-guide-badge">+5 ⭐</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
