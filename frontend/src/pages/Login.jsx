import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Heart, ImagePlus, LogIn, Sparkles, Trophy } from 'lucide-react';
import logoUrl from '../assets/logo.svg';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function validate() {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-split-page">
      <div className="auth-split-shell">
        <div className="auth-hero-panel">
          <div>
            <div className="auth-hero-badge">
              <Sparkles size={14} />
              <span>TaskPlanet Community Hub</span>
            </div>
            <h2 className="auth-hero-title">Share updates, photos &amp; climb the social board.</h2>
            <p className="auth-hero-sub">
              Connect with creators on 3W Social — post ideas, react in real time, and earn Social Points for every engagement.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <ImagePlus size={18} />
              <span>Text, photo uploads &amp; drag-and-drop composer</span>
            </div>
            <div className="auth-feature-item">
              <Heart size={18} />
              <span>Instant optimistic likes &amp; live comment threads</span>
            </div>
            <div className="auth-feature-item">
              <Trophy size={18} />
              <span>Top Active Users leaderboard &amp; creator ranks</span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-brand">
            <img src={logoUrl} alt="3W Social logo" width={42} height={42} />
            <div className="auth-brand-text">
              <h1>3W Social</h1>
              <p>Sign in to your account</p>
            </div>
          </div>

          <h2 className="auth-heading">Welcome back</h2>
          <p className="auth-subheading">Enter your credentials to jump into the community feed.</p>

          {serverError && <div className="alert-error">{serverError}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              {fieldErrors.email && <p className="field-error">{fieldErrors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="input-control-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input with-right-icon"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-right-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && <p className="field-error">{fieldErrors.password}</p>}
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: 6 }}
              disabled={submitting}
            >
              <LogIn size={17} />
              <span>{submitting ? 'Signing in...' : 'Log In'}</span>
            </button>
          </form>

          <p className="auth-footer-link">
            Don&apos;t have an account? <Link to="/signup">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
