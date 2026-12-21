const bcrypt = require('bcryptjs');
const crypto = require('crypto');

function isDemoMode() {
  if (process.env.DEMO_MODE === 'true') return true;
  const uri = (process.env.MONGO_URI || '').trim();
  return (
    !uri ||
    uri.includes('<username>') ||
    uri.includes('<password>') ||
    uri.includes('<cluster>') ||
    uri.includes('cluster0.xxxx.mongodb.net')
  );
}

const users = [];
const posts = [];
let seeded = false;

function makeId() {
  return crypto.randomBytes(12).toString('hex');
}

async function seedDemoData() {
  if (seeded) return;
  seeded = true;

  const salt = await bcrypt.genSalt(10);
  const demoPasswordHash = await bcrypt.hash('demo123', salt);
  const adminPasswordHash = await bcrypt.hash('Admin2026!', salt);
  const now = Date.now();

  const admin = {
    _id: makeId(),
    name: 'Admin User',
    email: 'admin@company.com',
    password: adminPasswordHash,
    profileImage: '',
    createdAt: new Date(now - 1000 * 60 * 240),
    updatedAt: new Date(now - 1000 * 60 * 240),
  };

  const alice = {
    _id: makeId(),
    name: 'Alex Sharma',
    email: 'alex@3wsocial.com',
    password: demoPasswordHash,
    profileImage: '',
    createdAt: new Date(now - 1000 * 60 * 180),
    updatedAt: new Date(now - 1000 * 60 * 180),
  };

  const priya = {
    _id: makeId(),
    name: 'Priya Verma',
    email: 'priya@3wsocial.com',
    password: demoPasswordHash,
    profileImage: '',
    createdAt: new Date(now - 1000 * 60 * 120),
    updatedAt: new Date(now - 1000 * 60 * 120),
  };

  users.push(admin, alice, priya);

  posts.push(
    {
      _id: makeId(),
      user: alice._id,
      text: 'Welcome to 3W Social! Excited to share updates, photos, and connect with the TaskPlanet community.',
      image: '',
      likes: [priya._id],
      comments: [
        {
          _id: makeId(),
          user: priya._id,
          text: 'Looks super clean! Excited to test likes and comments.',
          createdAt: new Date(now - 1000 * 60 * 40),
        },
      ],
      createdAt: new Date(now - 1000 * 60 * 90),
      updatedAt: new Date(now - 1000 * 60 * 40),
    },
    {
      _id: makeId(),
      user: priya._id,
      text: 'Tip: You can create text-only posts, image-only posts, or both — and filter by Most Liked or Most Commented.',
      image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=80',
      likes: [alice._id],
      comments: [],
      createdAt: new Date(now - 1000 * 60 * 30),
      updatedAt: new Date(now - 1000 * 60 * 30),
    }
  );
}

function findUserByEmail(email) {
  return users.find((u) => u.email === email.toLowerCase()) || null;
}

function findUserById(id) {
  return users.find((u) => u._id === id) || null;
}

async function createUser({ name, email, password, profileImage = '' }) {
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  const now = new Date();

  const user = {
    _id: makeId(),
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    profileImage,
    createdAt: now,
    updatedAt: now,
  };
  users.push(user);
  return user;
}

function updateUserProfile(id, { name, profileImage }) {
  const user = findUserById(id);
  if (!user) return null;
  if (typeof name === 'string' && name.trim()) {
    user.name = name.trim();
  }
  if (typeof profileImage === 'string') {
    user.profileImage = profileImage;
  }
  user.updatedAt = new Date();
  return user;
}

function formatUserRef(userId) {
  const u = findUserById(userId);
  if (!u) return { _id: '', name: 'Unknown User', profileImage: '' };
  return {
    _id: u._id,
    name: u.name,
    email: u.email,
    profileImage: u.profileImage || '',
  };
}

function formatComment(comment) {
  const u = findUserById(comment.user);
  return {
    _id: comment._id,
    user: u
      ? { _id: u._id, name: u.name, profileImage: u.profileImage || '' }
      : { _id: '', name: 'Unknown User', profileImage: '' },
    text: comment.text,
    createdAt: comment.createdAt,
  };
}

function formatPost(post, currentUserId = null) {
  const likes = post.likes.map((uid) => {
    const u = findUserById(uid);
    return u
      ? { _id: u._id, name: u.name, profileImage: u.profileImage || '' }
      : { _id: '', name: 'Unknown User', profileImage: '' };
  });
  const comments = post.comments.map(formatComment);
  const isLiked = Boolean(
    currentUserId && post.likes.includes(currentUserId.toString())
  );

  return {
    _id: post._id,
    user: formatUserRef(post.user),
    text: post.text || '',
    image: post.image || '',
    likes,
    likeCount: likes.length,
    commentCount: comments.length,
    isLiked,
    comments,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function getPosts({
  page = 1,
  limit = 10,
  sort = 'latest',
  search = '',
  author = '',
  onlyImages = false,
  currentUserId = null,
}) {
  let list = [...posts];

  if (author) {
    list = list.filter((p) => p.user === author);
  }

  if (onlyImages) {
    list = list.filter((p) => Boolean(p.image));
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter((p) => {
      const owner = findUserById(p.user);
      const ownerMatch = owner && owner.name.toLowerCase().includes(q);
      const textMatch = (p.text || '').toLowerCase().includes(q);
      return ownerMatch || textMatch;
    });
  }

  list.sort((a, b) => {
    if (sort === 'mostLiked') {
      return b.likes.length - a.likes.length || new Date(b.createdAt) - new Date(a.createdAt);
    }
    if (sort === 'mostCommented') {
      return b.comments.length - a.comments.length || new Date(b.createdAt) - new Date(a.createdAt);
    }
    if (sort === 'forYou') {
      const scoreB = b.likes.length + b.comments.length;
      const scoreA = a.likes.length + a.comments.length;
      return scoreB - scoreA || new Date(b.createdAt) - new Date(a.createdAt);
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const totalPosts = list.length;
  const totalPages = Math.max(1, Math.ceil(totalPosts / limit));
  const skip = (page - 1) * limit;
  const sliced = list.slice(skip, skip + limit).map((p) => formatPost(p, currentUserId));

  return {
    posts: sliced,
    currentPage: page,
    totalPages,
    totalPosts,
    hasNextPage: page < totalPages,
  };
}

function createPost({ userId, text = '', image = '' }) {
  const now = new Date();
  const post = {
    _id: makeId(),
    user: userId,
    text,
    image,
    likes: [],
    comments: [],
    createdAt: now,
    updatedAt: now,
  };
  posts.unshift(post);
  return formatPost(post, userId);
}

function findPostById(id) {
  return posts.find((p) => p._id === id) || null;
}

function deletePost(id) {
  const idx = posts.findIndex((p) => p._id === id);
  if (idx >= 0) posts.splice(idx, 1);
}

function updatePost(id, userId, text) {
  const post = findPostById(id);
  if (!post) return null;
  post.text = text;
  post.updatedAt = new Date();
  return formatPost(post, userId);
}

function getHighlights(currentUserId = null) {
  const statsByUser = new Map();

  for (const post of posts) {
    const ownerId = post.user;
    if (!statsByUser.has(ownerId)) {
      statsByUser.set(ownerId, { postsCount: 0, likesReceived: 0, commentsReceived: 0 });
    }
    const entry = statsByUser.get(ownerId);
    entry.postsCount += 1;
    entry.likesReceived += post.likes.length;
    entry.commentsReceived += post.comments.length;
  }

  const topContributors = Array.from(statsByUser.entries())
    .map(([uid, s]) => {
      const u = findUserById(uid);
      const points = s.postsCount * 10 + s.likesReceived * 2 + s.commentsReceived * 5;
      return {
        _id: uid,
        name: u ? u.name : 'Unknown User',
        profileImage: u ? u.profileImage || '' : '',
        postsCount: s.postsCount,
        likesReceived: s.likesReceived,
        points,
      };
    })
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);

  const myStats = currentUserId ? statsByUser.get(currentUserId.toString()) : null;
  const myPoints = myStats
    ? myStats.postsCount * 10 + myStats.likesReceived * 2 + myStats.commentsReceived * 5
    : 0;

  const notifications = [];
  if (currentUserId) {
    const uidStr = currentUserId.toString();
    for (const post of posts) {
      if (post.user !== uidStr) continue;
      const snippet = (post.text || 'your photo post').slice(0, 48);

      for (const likerId of post.likes) {
        if (likerId === uidStr) continue;
        const actor = findUserById(likerId);
        notifications.push({
          id: `like-${post._id}-${likerId}`,
          type: 'like',
          actorName: actor ? actor.name : 'Someone',
          actorAvatar: actor ? actor.profileImage || '' : '',
          postId: post._id,
          postSnippet: snippet,
          createdAt: post.updatedAt || post.createdAt,
        });
      }

      for (const comment of post.comments) {
        if (comment.user === uidStr) continue;
        const actor = findUserById(comment.user);
        notifications.push({
          id: `comment-${post._id}-${comment._id}`,
          type: 'comment',
          actorName: actor ? actor.name : 'Someone',
          actorAvatar: actor ? actor.profileImage || '' : '',
          postId: post._id,
          postSnippet: comment.text.slice(0, 48),
          createdAt: comment.createdAt,
        });
      }
    }
    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  return {
    myPoints,
    myPostsCount: myStats ? myStats.postsCount : 0,
    myLikesReceived: myStats ? myStats.likesReceived : 0,
    topContributors,
    notifications: notifications.slice(0, 10),
  };
}

function toggleLike(postId, userId) {
  const post = findPostById(postId);
  if (!post) return null;

  const idx = post.likes.indexOf(userId);
  if (idx >= 0) {
    post.likes.splice(idx, 1);
  } else {
    post.likes.push(userId);
  }
  post.updatedAt = new Date();
  return formatPost(post, userId);
}

function addComment(postId, userId, text) {
  const post = findPostById(postId);
  if (!post) return null;

  post.comments.push({
    _id: makeId(),
    user: userId,
    text,
    createdAt: new Date(),
  });
  post.updatedAt = new Date();
  const formatted = formatPost(post, userId);
  return {
    post: formatted,
    comment: formatted.comments[formatted.comments.length - 1],
  };
}

function deleteComment(postId, commentId, currentUserId) {
  const post = findPostById(postId);
  if (!post) return { status: 404, message: 'Post not found.' };

  const comment = post.comments.find((c) => c._id === commentId);
  if (!comment) return { status: 404, message: 'Comment not found.' };

  if (comment.user !== currentUserId && post.user !== currentUserId) {
    return { status: 403, message: 'Forbidden. You cannot delete this comment.' };
  }

  post.comments = post.comments.filter((c) => c._id !== commentId);
  post.updatedAt = new Date();
  return { status: 200, post: formatPost(post, currentUserId) };
}

module.exports = {
  isDemoMode,
  seedDemoData,
  findUserByEmail,
  findUserById,
  createUser,
  updateUserProfile,
  formatPost,
  getPosts,
  createPost,
  findPostById,
  deletePost,
  updatePost,
  getHighlights,
  toggleLike,
  addComment,
  deleteComment,
};
