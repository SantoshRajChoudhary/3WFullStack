import { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Moon, Star, Sun, User, UserCog, Users } from 'lucide-react';
import logoUrl from '../assets/logo.svg';
import { formatRelativeTime } from '../utils/timeAgo';
import ProfileAvatar from './ProfileAvatar';
import SearchBar from './SearchBar';

export default function Navbar({
  user,
  theme,
  onToggleTheme,
  points = 0,
  notifications = [],
  searchValue,
  onSearchChange,
  onSearchClear,
  onSearchSubmit,
  showMyPosts,
  onToggleMyPosts,
  onOpenProfile,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const actionsRef = useRef(null);

  useEffect(() => {
    function handleOutside(event) {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setMenuOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = user?.name || user?.email || 'User';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand">
          <img src={logoUrl} alt="3W Social logo" width={36} height={36} />
          <span className="navbar-brand-name">3W Social</span>
        </div>

        <div className="navbar-search-desktop">
          <SearchBar
            value={searchValue}
            onChange={onSearchChange}
            onClear={onSearchClear}
            onSubmit={onSearchSubmit}
          />
        </div>

        <div className="navbar-actions" ref={actionsRef}>
          <div
            className="points-pill"
            title="Social Points: +10/post, +2/like, +5/comment"
          >
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            <span>{points}</span>
          </div>

          <button
            type="button"
            className="icon-circle-btn"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} />}
          </button>

          <button
            type="button"
            className="icon-circle-btn"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setMenuOpen(false);
            }}
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="notif-count-badge">
                {notifications.length > 9 ? '9+' : notifications.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="popover-menu" role="dialog" aria-label="Notifications">
              <div className="popover-header">
                <div className="popover-title">Notifications</div>
                <div className="popover-sub">Recent likes &amp; comments on your posts</div>
              </div>
              {notifications.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', padding: '6px 8px' }}>
                  No recent activity yet. Share a post to start engaging!
                </p>
              ) : (
                <div className="notif-list">
                  {notifications.map((item) => (
                    <div key={item.id} className="notif-item">
                      <ProfileAvatar src={item.actorAvatar} name={item.actorName} size={28} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="notif-item-text">
                          <strong>{item.actorName}</strong>{' '}
                          {item.type === 'like' ? 'liked your post' : 'commented on your post'}
                        </div>
                        <div className="notif-item-snippet">
                          &ldquo;{item.postSnippet}&rdquo; &bull; {formatRelativeTime(item.createdAt)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            aria-label="Open profile menu"
            onClick={() => {
              setMenuOpen((prev) => !prev);
              setNotifOpen(false);
            }}
          >
            <ProfileAvatar
              src={user?.profileImage}
              name={displayName}
              size={39}
              ring
            />
          </button>

          <button
            type="button"
            className="nav-logout-btn"
            onClick={onLogout}
            title="Log out"
          >
            <LogOut size={16} />
            <span className="nav-logout-label">Logout</span>
          </button>

          {menuOpen && (
            <div className="popover-menu" role="menu">
              <div className="popover-header">
                <div className="popover-title">{displayName}</div>
                <div className="popover-sub">{user?.email}</div>
              </div>
              <button
                type="button"
                className="popover-item"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenProfile?.();
                }}
              >
                <UserCog size={16} />
                <span>My Profile</span>
              </button>
              <button
                type="button"
                className="popover-item"
                onClick={() => {
                  onToggleMyPosts(false);
                  setMenuOpen(false);
                }}
              >
                <Users size={16} />
                <span>All Community Posts</span>
              </button>
              <button
                type="button"
                className="popover-item"
                onClick={() => {
                  onToggleMyPosts(!showMyPosts);
                  setMenuOpen(false);
                }}
              >
                <User size={16} />
                <span>{showMyPosts ? 'Show Full Feed' : 'My Posts'}</span>
              </button>
              <button
                type="button"
                className="popover-item danger"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
