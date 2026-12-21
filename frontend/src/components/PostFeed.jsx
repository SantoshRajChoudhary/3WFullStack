import EmptyState from './EmptyState';
import PostCard from './PostCard';
import SkeletonPost from './SkeletonPost';

export default function PostFeed({
  posts,
  viewMode = 'list',
  loading,
  loadingMore,
  error,
  hasMore,
  totalPosts,
  currentUser,
  savedIds = [],
  searchQuery,
  onRetry,
  onLoadMore,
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
  if (loading) {
    return <SkeletonPost count={3} />;
  }

  if (error && posts.length === 0) {
    return (
      <div className="card state-card">
        <div className="alert-error" style={{ justifyContent: 'center' }}>
          {error}
        </div>
        <button type="button" className="btn-primary" onClick={onRetry}>
          Try Again
        </button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        title="No posts found"
        description={
          searchQuery
            ? `No posts matched "${searchQuery}". Try searching a different term.`
            : 'Be the first to share a post with the 3W Social community!'
        }
      />
    );
  }

  return (
    <>
      {error && (
        <div className="alert-error">
          <span>{error}</span>
          <button type="button" onClick={onRetry} style={{ fontWeight: 700, color: 'inherit' }}>
            Retry
          </button>
        </div>
      )}

      <div className={viewMode === 'grid' ? 'post-feed-grid' : 'post-feed-list'}>
        {posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            currentUser={currentUser}
            isSaved={savedIds.includes(post._id)}
            onToggleLike={onToggleLike}
            onToggleSave={onToggleSave}
            onAddComment={onAddComment}
            onFetchComments={onFetchComments}
            onDeleteComment={onDeleteComment}
            onUpdatePost={onUpdatePost}
            onRequestDelete={onRequestDelete}
            onOpenLikesModal={onOpenLikesModal}
            onOpenImage={onOpenImage}
            onSelectAuthor={onSelectAuthor}
            onSelectTag={onSelectTag}
            onSharePost={onSharePost}
          />
        ))}
      </div>

      <div className="pagination-wrap">
        <span className="pagination-info">
          Showing {posts.length} of {totalPosts} posts
        </span>
        {hasMore && (
          <button
            type="button"
            className="btn-outline"
            disabled={loadingMore}
            onClick={onLoadMore}
          >
            {loadingMore ? 'Loading more...' : 'Load More Posts'}
          </button>
        )}
      </div>
    </>
  );
}
