import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Globe, LayoutGrid, LayoutList, Plus, RefreshCw, UserCheck } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import CreatePost from '../components/CreatePost';
import ImageLightbox from '../components/ImageLightbox';
import LeaderboardPanel from '../components/LeaderboardPanel';
import LikesModal from '../components/LikesModal';
import MomentsStrip from '../components/MomentsStrip';
import Navbar from '../components/Navbar';
import PostFeed from '../components/PostFeed';
import ProfileModal from '../components/ProfileModal';
import SearchBar from '../components/SearchBar';
import Sidebar from '../components/Sidebar';
import Toast from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { postService } from '../services/api';

const FEED_TABS = [
  { id: 'all', label: 'All Posts', sort: 'latest', onlyImages: false },
  { id: 'forYou', label: 'For You', sort: 'forYou', onlyImages: false },
  { id: 'photos', label: 'With Photos', sort: 'latest', onlyImages: true },
  { id: 'mostLiked', label: 'Most Liked', sort: 'mostLiked', onlyImages: false },
  { id: 'mostCommented', label: 'Most Commented', sort: 'mostCommented', onlyImages: false },
];

const DEFAULT_TAGS = [
  { tag: '#3WSocial', count: 0 },
  { tag: '#Showcase', count: 0 },
  { tag: '#Update', count: 0 },
  { tag: '#Tech', count: 0 },
];

export default function SocialFeed() {
  const { user, logout, updateProfile } = useAuth();
  const userId = user?._id || user?.id || 'guest';

  const [theme, setTheme] = useState(() => localStorage.getItem('tp_theme') || 'light');
  const [viewMode, setViewMode] = useState('list');
  const [activeTab, setActiveTab] = useState('all');
  const [showMyPosts, setShowMyPosts] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(`tp_saved_${userId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [posts, setPosts] = useState([]);
  const postsRef = useRef(posts);
  postsRef.current = posts;

  const [highlights, setHighlights] = useState({
    myPoints: 0,
    myPostsCount: 0,
    myLikesReceived: 0,
    topContributors: [],
    notifications: [],
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalPosts: 0,
    hasNextPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  const [likesModalUsers, setLikesModalUsers] = useState(null);
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [expandComposerSignal, setExpandComposerSignal] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('tp_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(`tp_saved_${userId}`, JSON.stringify(savedIds));
  }, [savedIds, userId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2600);
  }, []);

  const loadHighlights = useCallback(async () => {
    try {
      const data = await postService.getHighlights();
      setHighlights(data);
    } catch {
      // Highlights are non-blocking; feed handles backend availability errors
    }
  }, []);

  const selectedTabConfig = FEED_TABS.find((t) => t.id === activeTab) || FEED_TABS[0];

  const loadPosts = useCallback(
    async (pageToFetch = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setFeedError('');

      try {
        const authorFilter = selectedAuthor
          ? selectedAuthor._id
          : showMyPosts
          ? userId
          : '';

        const data = await postService.getPosts({
          page: pageToFetch,
          limit: 10,
          sort: selectedTabConfig.sort,
          onlyImages: selectedTabConfig.onlyImages,
          search: debouncedSearch,
          author: authorFilter,
        });

        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setPagination({
          currentPage: data.currentPage ?? data.pagination?.currentPage ?? pageToFetch,
          totalPages: data.totalPages ?? data.pagination?.totalPages ?? 1,
          totalPosts: data.totalPosts ?? data.pagination?.totalPosts ?? 0,
          hasNextPage: data.hasNextPage ?? data.pagination?.hasNextPage ?? false,
        });
      } catch (err) {
        setFeedError(err.message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      selectedTabConfig.sort,
      selectedTabConfig.onlyImages,
      debouncedSearch,
      showMyPosts,
      selectedAuthor,
      userId,
    ]
  );

  useEffect(() => {
    loadPosts(1, false);
  }, [loadPosts]);

  useEffect(() => {
    loadHighlights();
  }, [loadHighlights]);

  const trendingTags = useMemo(() => {
    const counts = new Map();
    for (const post of posts) {
      const matches = (post.text || '').match(/#[a-zA-Z0-9_]+/g) || [];
      for (const raw of matches) {
        counts.set(raw, (counts.get(raw) || 0) + 1);
      }
    }
    if (counts.size === 0) return DEFAULT_TAGS;
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [posts]);

  const displayedPosts = useMemo(() => {
    if (!showSavedOnly) return posts;
    return posts.filter((p) => savedIds.includes(p._id));
  }, [posts, showSavedOnly, savedIds]);

  const handlePostCreated = useCallback(
    (newPost) => {
      setPosts((prev) => [newPost, ...prev]);
      setPagination((prev) => ({
        ...prev,
        totalPosts: (prev.totalPosts || 0) + 1,
      }));
      loadHighlights();
      showToast('Post published!');
    },
    [loadHighlights, showToast]
  );

  const handleToggleLike = useCallback(
    async (postId) => {
      if (!user) return;
      const currentUserId = user._id || user.id;
      const rollbackSnapshot = postsRef.current;

      setPosts((prev) =>
        prev.map((post) => {
          if (post._id !== postId) return post;
          const currentLikes = post.likes || [];
          const alreadyLiked =
            typeof post.isLiked === 'boolean'
              ? post.isLiked
              : currentLikes.some((u) => (u._id || u) === currentUserId);

          const nextLikes = alreadyLiked
            ? currentLikes.filter((u) => (u._id || u) !== currentUserId)
            : [
                ...currentLikes,
                {
                  _id: currentUserId,
                  name: user.name,
                  profileImage: user.profileImage || '',
                },
              ];

          return {
            ...post,
            isLiked: !alreadyLiked,
            likes: nextLikes,
            likeCount: nextLikes.length,
          };
        })
      );

      try {
        const { post: updatedPost } = await postService.toggleLikePost(postId);
        setPosts((prev) => prev.map((p) => (p._id === postId ? updatedPost : p)));
        loadHighlights();
      } catch (err) {
        setPosts(rollbackSnapshot);
        setFeedError(err.message);
      }
    },
    [user, loadHighlights]
  );

  const handleToggleSave = useCallback(
    (postId) => {
      setSavedIds((prev) => {
        const exists = prev.includes(postId);
        const next = exists ? prev.filter((id) => id !== postId) : [...prev, postId];
        showToast(exists ? 'Removed from Saved' : 'Saved post!');
        return next;
      });
    },
    [showToast]
  );

  const handleAddComment = useCallback(
    async (postId, text) => {
      const { post: updatedPost } = await postService.addComment(postId, text);
      setPosts((prev) => prev.map((p) => (p._id === postId ? updatedPost : p)));
      loadHighlights();
      showToast('Comment added!');
    },
    [loadHighlights, showToast]
  );

  const handleFetchComments = useCallback(async (postId) => {
    const { comments, commentCount } = await postService.getComments(postId);
    setPosts((prev) =>
      prev.map((p) =>
        p._id === postId ? { ...p, comments, commentCount } : p
      )
    );
  }, []);

  const handleUpdatePost = useCallback(
    async (postId, nextText) => {
      const { post: updatedPost } = await postService.updatePost(postId, nextText);
      setPosts((prev) => prev.map((p) => (p._id === postId ? updatedPost : p)));
      showToast('Post updated!');
    },
    [showToast]
  );

  const handleDeleteComment = useCallback(
    async (postId, commentId) => {
      const { post: updatedPost } = await postService.deleteComment(postId, commentId);
      setPosts((prev) => prev.map((p) => (p._id === postId ? updatedPost : p)));
      loadHighlights();
      showToast('Comment deleted');
    },
    [loadHighlights, showToast]
  );

  const handleSaveProfile = useCallback(
    async (formData) => {
      await updateProfile(formData);
      await Promise.all([loadPosts(1, false), loadHighlights()]);
      showToast('Profile updated!');
    },
    [updateProfile, loadPosts, loadHighlights, showToast]
  );

  async function handleConfirmDelete() {
    if (!postToDelete) return;
    setDeletingPost(true);
    try {
      await postService.deletePost(postToDelete._id);
      setPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
      setSavedIds((prev) => prev.filter((id) => id !== postToDelete._id));
      setPagination((prev) => ({
        ...prev,
        totalPosts: Math.max(0, (prev.totalPosts || 1) - 1),
      }));
      setPostToDelete(null);
      loadHighlights();
      showToast('Post deleted');
    } catch (err) {
      setFeedError(err.message);
      setPostToDelete(null);
    } finally {
      setDeletingPost(false);
    }
  }

  const handleSelectAuthor = useCallback((author) => {
    setShowMyPosts(false);
    setShowSavedOnly(false);
    setSelectedAuthor(author);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTag = useCallback((tag) => {
    setShowSavedOnly(false);
    setSearchInput(tag);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSharePost = useCallback(
    async (post) => {
      const author = post.user?.name || 'Member';
      const snippet = post.text ? `${author}: "${post.text}"` : `Photo post by ${author}`;
      const shareContent = `${snippet}\n${window.location.origin}`;

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareContent);
        }
        showToast('Post copied to clipboard!');
      } catch {
        showToast('Ready to share!');
      }
    },
    [showToast]
  );

  function handleFabClick() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setExpandComposerSignal((n) => n + 1);
  }

  return (
    <div>
      <Navbar
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        points={highlights.myPoints}
        notifications={highlights.notifications}
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        onSearchClear={() => setSearchInput('')}
        onSearchSubmit={() => loadPosts(1, false)}
        showMyPosts={showMyPosts}
        onToggleMyPosts={(nextVal) => {
          setSelectedAuthor(null);
          setShowSavedOnly(false);
          setShowMyPosts(nextVal);
        }}
        onOpenProfile={() => setProfileModalOpen(true)}
        onLogout={logout}
      />

      <div className="feed-layout-three">
        <Sidebar
          user={user}
          myPoints={highlights.myPoints}
          myPostsCount={highlights.myPostsCount}
          savedCount={savedIds.length}
          activeTab={activeTab}
          showMyPosts={showMyPosts}
          showSavedOnly={showSavedOnly}
          selectedAuthor={selectedAuthor}
          onSelectTab={setActiveTab}
          onToggleMyPosts={(nextVal) => {
            setSelectedAuthor(null);
            setShowSavedOnly(false);
            setShowMyPosts(nextVal);
          }}
          onToggleSavedOnly={setShowSavedOnly}
          onSelectAuthor={handleSelectAuthor}
          onOpenProfile={() => setProfileModalOpen(true)}
        />

        <main className="feed-main">
          <div className="mobile-search-wrap">
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              onClear={() => setSearchInput('')}
              onSubmit={() => loadPosts(1, false)}
            />
          </div>

          <div className="hub-banner">
            <div>
              <div className="hub-banner-title">
                3W Social Hub &bull; {pagination.totalPosts} Posts
              </div>
              <div className="hub-banner-sub">
                Hi {user?.name || 'Creator'}! Share updates with #hashtags to earn +10 ⭐ Social Points.
              </div>
            </div>
            <div className="hub-actions-group">
              <button
                type="button"
                className="hub-refresh-btn"
                onClick={() => {
                  loadPosts(1, false);
                  loadHighlights();
                }}
                title="Refresh feed"
                aria-label="Refresh feed"
              >
                <RefreshCw size={15} className={loading ? 'spin-icon' : ''} />
              </button>
              <button
                type="button"
                className="hub-banner-btn"
                onClick={handleFabClick}
              >
                + New Post
              </button>
            </div>
          </div>

          <MomentsStrip
            posts={posts}
            onOpenImage={(src, alt) => setLightboxMedia({ src, alt })}
          />

          <CreatePost
            user={user}
            onPostCreated={handlePostCreated}
            expandSignal={expandComposerSignal}
          />

          <div className="feed-toolbar-row">
            <div className="feed-nav-row" role="tablist" aria-label="Feed navigation">
              {FEED_TABS.map((tab) => {
                const isActive =
                  !showMyPosts && !showSavedOnly && !selectedAuthor && activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`feed-nav-chip ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedAuthor(null);
                      setShowMyPosts(false);
                      setShowSavedOnly(false);
                      setActiveTab(tab.id);
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <button
                type="button"
                role="tab"
                aria-selected={showMyPosts}
                className={`feed-nav-chip ${showMyPosts ? 'active' : ''}`}
                onClick={() => {
                  setSelectedAuthor(null);
                  setShowSavedOnly(false);
                  setShowMyPosts((prev) => !prev);
                }}
              >
                My Posts
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={showSavedOnly}
                className={`feed-nav-chip ${showSavedOnly ? 'active' : ''}`}
                onClick={() => {
                  setSelectedAuthor(null);
                  setShowMyPosts(false);
                  setShowSavedOnly((prev) => !prev);
                }}
              >
                Saved ({savedIds.length})
              </button>
            </div>

            <div className="view-mode-switch" role="group" aria-label="Feed layout">
              <button
                type="button"
                className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                title="Feed list view"
                aria-label="Feed list view"
              >
                <LayoutList size={16} />
              </button>
              <button
                type="button"
                className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="2-column grid view"
                aria-label="2-column grid view"
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          </div>

          {selectedAuthor && (
            <div className="active-filter-banner">
              <span>Viewing posts by {selectedAuthor.name}</span>
              <button
                type="button"
                style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}
                onClick={() => setSelectedAuthor(null)}
              >
                Show All
              </button>
            </div>
          )}

          {debouncedSearch && (
            <div className="active-filter-banner">
              <span>Showing results for &ldquo;{debouncedSearch}&rdquo;</span>
              <button
                type="button"
                style={{ color: 'inherit', fontWeight: 700, textDecoration: 'underline' }}
                onClick={() => setSearchInput('')}
              >
                Clear
              </button>
            </div>
          )}

          <PostFeed
            posts={displayedPosts}
            viewMode={viewMode}
            loading={loading}
            loadingMore={loadingMore}
            error={feedError}
            hasMore={!showSavedOnly && pagination.hasNextPage}
            totalPosts={showSavedOnly ? displayedPosts.length : pagination.totalPosts}
            currentUser={user}
            savedIds={savedIds}
            searchQuery={debouncedSearch}
            onRetry={() => loadPosts(1, false)}
            onLoadMore={() => loadPosts(pagination.currentPage + 1, true)}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onAddComment={handleAddComment}
            onFetchComments={handleFetchComments}
            onDeleteComment={handleDeleteComment}
            onUpdatePost={handleUpdatePost}
            onRequestDelete={setPostToDelete}
            onOpenLikesModal={setLikesModalUsers}
            onOpenImage={(src, alt) => setLightboxMedia({ src, alt })}
            onSelectAuthor={handleSelectAuthor}
            onSelectTag={handleSelectTag}
            onSharePost={handleSharePost}
          />
        </main>

        <LeaderboardPanel
          topContributors={highlights.topContributors}
          trendingTags={trendingTags}
          activeSearch={searchInput}
          selectedAuthor={selectedAuthor}
          onSelectAuthor={handleSelectAuthor}
          onSelectTag={handleSelectTag}
        />
      </div>

      <button
        type="button"
        className="mobile-fab"
        onClick={handleFabClick}
        aria-label="Create a new post"
      >
        <Plus size={24} />
      </button>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <div className="mobile-bottom-nav-inner">
          <button
            type="button"
            className={`mobile-bottom-btn ${!showMyPosts && !showSavedOnly && !selectedAuthor ? 'active' : ''}`}
            onClick={() => {
              setSelectedAuthor(null);
              setShowMyPosts(false);
              setShowSavedOnly(false);
            }}
          >
            <Globe size={18} />
            <span>Social</span>
          </button>

          <button
            type="button"
            className={`mobile-bottom-btn ${showSavedOnly ? 'active' : ''}`}
            onClick={() => {
              setSelectedAuthor(null);
              setShowMyPosts(false);
              setShowSavedOnly(true);
            }}
          >
            <Bookmark size={18} />
            <span>Saved</span>
          </button>

          <button
            type="button"
            className={`mobile-bottom-btn ${showMyPosts ? 'active' : ''}`}
            onClick={() => {
              setSelectedAuthor(null);
              setShowSavedOnly(false);
              setShowMyPosts(true);
            }}
          >
            <UserCheck size={18} />
            <span>My Posts</span>
          </button>
        </div>
      </nav>

      {likesModalUsers && (
        <LikesModal
          users={likesModalUsers}
          onClose={() => setLikesModalUsers(null)}
        />
      )}

      {lightboxMedia && (
        <ImageLightbox
          src={lightboxMedia.src}
          alt={lightboxMedia.alt}
          onClose={() => setLightboxMedia(null)}
        />
      )}

      {postToDelete && (
        <ConfirmDialog
          title="Delete Post"
          description="Are you sure you want to permanently delete this post?"
          confirmLabel="Delete Post"
          loading={deletingPost}
          onConfirm={handleConfirmDelete}
          onCancel={() => setPostToDelete(null)}
        />
      )}

      {profileModalOpen && (
        <ProfileModal
          user={user}
          stats={highlights}
          onSave={handleSaveProfile}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
