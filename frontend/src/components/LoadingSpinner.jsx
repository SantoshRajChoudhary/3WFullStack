export default function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  return (
    <div
      className={fullPage ? 'auth-page' : 'card state-card'}
      role="status"
      aria-live="polite"
    >
      <div>
        <div className="spinner" />
        <p>{label}</p>
      </div>
    </div>
  );
}
