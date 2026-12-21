import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Camera, Eye, EyeOff, Heart, ImagePlus, Sparkles, Trash2, Trophy, UserPlus } from 'lucide-react';
import logoUrl from '../assets/logo.svg';
import ProfileAvatar from '../components/ProfileAvatar';
import { useAuth } from '../context/AuthContext';
import { validateImageFile } from '../utils/imageHelper';

export default function Signup() {
  const { signup, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const avatarInputRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileFile, setProfileFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setServerError(validationError);
      return;
    }

    setServerError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setProfileFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleRemoveAvatar() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setProfileFile(null);
    setPreviewUrl('');
  }

  function validate() {
    const errors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    }

    if (!email.trim()) {
      errors.email = 'Email is required.';
    } else if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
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
      const formData = new FormData();
      formData.append('name', fullName.trim());
      formData.append('email', email.trim());
      formData.append('password', password);
      if (profileFile) {
        formData.append('profileImage', profileFile);
      }

      await signup(formData);
      navigate('/', { replace: true });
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
              <span>Join 3W Social</span>
            </div>
            <h2 className="auth-hero-title">Build your profile and start sharing today.</h2>
            <p className="auth-hero-sub">
              Publish posts, showcase photos, earn Social Points, and interact with the entire community.
            </p>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feature-item">
              <ImagePlus size={18} />
              <span>Upload profile photos &amp; post media effortlessly</span>
            </div>
            <div className="auth-feature-item">
              <Heart size={18} />
              <span>Get instant notifications on likes &amp; comments</span>
            </div>
            <div className="auth-feature-item">
              <Trophy size={18} />
              <span>Unlock Rising, Silver, Gold &amp; Platinum ranks</span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-brand">
            <img src={logoUrl} alt="3W Social logo" width={42} height={42} />
            <div className="auth-brand-text">
              <h1>3W Social</h1>
              <p>Create your free account</p>
            </div>
          </div>

          <h2 className="auth-heading">Get started</h2>
          <p className="auth-subheading">Fill in your details to join the community feed.</p>

          {serverError && <div className="alert-error">{serverError}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="signup-fullname">
                Full Name
              </label>
              <input
                id="signup-fullname"
                type="text"
                className="form-input"
                placeholder="e.g. Alex Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
              />
              {fieldErrors.fullName && <p className="field-error">{fieldErrors.fullName}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="signup-email">
                Email Address
              </label>
              <input
                id="signup-email"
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
              <label className="form-label" htmlFor="signup-password">
                Password
              </label>
              <div className="input-control-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input with-right-icon"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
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

            <div className="form-group">
              <label className="form-label" htmlFor="signup-confirm">
                Confirm Password
              </label>
              <div className="input-control-wrap">
                <input
                  id="signup-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="form-input with-right-icon"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-right-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="field-error">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <div className="form-group">
              <span className="form-label">Profile Image (Optional)</span>
              <div className="avatar-upload-row">
                <ProfileAvatar
                  src={previewUrl}
                  name={fullName || 'User'}
                  size={48}
                  ring
                />
                <div className="avatar-upload-actions">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    hidden
                    onChange={handleAvatarSelect}
                  />
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Camera size={15} />
                    <span>Upload Photo</span>
                  </button>
                  {previewUrl && (
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '7px 12px', fontSize: '0.82rem', color: 'var(--danger)' }}
                      onClick={handleRemoveAvatar}
                    >
                      <Trash2 size={15} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', marginTop: 6 }}
              disabled={submitting}
            >
              <UserPlus size={17} />
              <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
            </button>
          </form>

          <p className="auth-footer-link">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
