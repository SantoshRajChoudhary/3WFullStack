import { memo } from 'react';
import { getInitials } from '../utils/timeAgo';

const ProfileAvatar = memo(function ProfileAvatar({
  src = '',
  name = '',
  size = 40,
  ring = false,
}) {
  const fontSize = Math.max(11, Math.round(size * 0.36));

  return (
    <div
      className={`avatar-wrapper ${ring ? 'ring' : ''}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={name || 'User avatar'}
          className="avatar-img"
        />
      ) : (
        <span className="avatar-initials" style={{ fontSize }}>
          {getInitials(name)}
        </span>
      )}
    </div>
  );
});

export default ProfileAvatar;
