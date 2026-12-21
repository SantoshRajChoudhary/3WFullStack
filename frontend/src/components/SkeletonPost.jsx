export default function SkeletonPost({ count = 3 }) {
  return (
    <div className="post-feed-list" aria-label="Loading posts" role="status">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card skeleton-card">
          <div className="skeleton-row">
            <div className="skeleton-block skeleton-circle" />
            <div style={{ flex: 1 }}>
              <div
                className="skeleton-block"
                style={{ width: '38%', height: 14, marginBottom: 7 }}
              />
              <div className="skeleton-block" style={{ width: '24%', height: 10 }} />
            </div>
          </div>
          <div
            className="skeleton-block"
            style={{ width: '92%', height: 13, marginBottom: 8 }}
          />
          <div
            className="skeleton-block"
            style={{ width: '74%', height: 13, marginBottom: 14 }}
          />
          <div className="skeleton-block" style={{ width: '100%', height: 160 }} />
        </div>
      ))}
    </div>
  );
}
