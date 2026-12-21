const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const { configureCloudinary, uploadBufferToCloudinary } = require('../config/cloudinary');
const Post = require('../models/Post');
const User = require('../models/User');
const demoStore = require('../utils/demoStore');

const POPULATE_SPEC = [
  { path: 'user', select: 'name email profileImage' },
  { path: 'likes', select: 'name profileImage' },
  { path: 'comments.user', select: 'name profileImage' },
];

function formatUserRef(userDoc) {
  if (!userDoc) {
    return { _id: '', name: 'Unknown User', profileImage: '' };
  }
  return {
    _id: userDoc._id.toString(),
    name: userDoc.name,
    ...(userDoc.email ? { email: userDoc.email } : {}),
    profileImage: userDoc.profileImage || '',
  };
}

function formatComment(commentDoc) {
  return {
    _id: commentDoc._id.toString(),
    user: formatUserRef(commentDoc.user),
    text: commentDoc.text,
    createdAt: commentDoc.createdAt,
  };
}

function formatPost(postDoc, currentUserId = null) {
  const likes = (postDoc.likes || []).map(formatUserRef);
  const comments = (postDoc.comments || []).map(formatComment);
  const isLiked = Boolean(
    currentUserId && likes.some((liker) => liker._id === currentUserId.toString())
  );

  return {
    _id: postDoc._id.toString(),
    user: formatUserRef(postDoc.user),
    text: postDoc.text || '',
    image: postDoc.image || '',
    likes,
    likeCount: likes.length,
    commentCount: comments.length,
    isLiked,
    comments,
    createdAt: postDoc.createdAt,
    updatedAt: postDoc.updatedAt,
  };
}

function getSortStage(sortParam) {
  switch (sortParam) {
    case 'mostLiked':
      return { likeCount: -1, createdAt: -1 };
    case 'mostCommented':
      return { commentCount: -1, createdAt: -1 };
    case 'forYou':
      return { likeCount: -1, commentCount: -1, createdAt: -1 };
    case 'latest':
    default:
      return { createdAt: -1 };
  }
}

/**
 * POST /api/posts
 */
async function createPost(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const isDemo = process.env.DEMO_MODE === 'true';
    let image = '';

    if (req.file) {
      if (isDemo && !configureCloudinary()) {
        image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      } else {
        const uploadResult = await uploadBufferToCloudinary(
          req.file.buffer,
          '3w-social/posts'
        );
        image = uploadResult.secure_url;
      }
    } else if (typeof req.body.image === 'string' && req.body.image.trim()) {
      const candidate = req.body.image.trim();
      if (!/^https?:\/\/.+/i.test(candidate)) {
        return res.status(400).json({
          success: false,
          message: 'Image must be uploaded as a file or provided as a valid http(s) URL.',
        });
      }
      image = candidate;
    }

    if (!text && !image) {
      return res.status(400).json({
        success: false,
        message: 'At least one of text or image is required to publish a post.',
      });
    }

    if (isDemo) {
      const demoPost = demoStore.createPost({
        userId: req.user._id,
        text,
        image,
      });
      return res.status(201).json({
        success: true,
        message: 'Post created successfully',
        data: { post: demoPost },
      });
    }

    const created = await Post.create({
      user: req.user._id,
      text,
      image,
    });

    await created.populate(POPULATE_SPEC);

    return res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: {
        post: formatPost(created, req.user._id),
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts
 */
async function getPosts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const sortKey = req.query.sort || 'latest';
    const search = (req.query.search || '').trim();
    const authorId = (req.query.author || '').trim();
    const onlyImages = req.query.onlyImages === 'true';

    if (process.env.DEMO_MODE === 'true') {
      const result = demoStore.getPosts({
        page,
        limit,
        sort: sortKey,
        search,
        author: authorId,
        onlyImages,
        currentUserId: req.user ? req.user._id : null,
      });
      return res.status(200).json({
        success: true,
        message: 'Posts fetched successfully',
        data: {
          ...result,
          pagination: {
            page: result.currentPage,
            currentPage: result.currentPage,
            limit,
            totalPosts: result.totalPosts,
            totalPages: result.totalPages,
            hasNextPage: result.hasNextPage,
            hasMore: result.hasNextPage,
          },
        },
      });
    }

    const matchStage = {};

    if (authorId) {
      if (!mongoose.Types.ObjectId.isValid(authorId)) {
        return res.status(400).json({ success: false, message: 'Invalid author filter ID.' });
      }
      matchStage.user = new mongoose.Types.ObjectId(authorId);
    }

    if (onlyImages) {
      matchStage.image = { $ne: '' };
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchingUsers = await User.find({ name: regex }).select('_id').lean();
      const matchingUserIds = matchingUsers.map((u) => u._id);

      matchStage.$or = [{ text: regex }, { user: { $in: matchingUserIds } }];
    }

    const skip = (page - 1) * limit;
    const sortStage = getSortStage(sortKey);

    const [aggregatedPosts, totalPosts] = await Promise.all([
      Post.aggregate([
        { $match: matchStage },
        {
          $addFields: {
            likeCount: { $size: { $ifNull: ['$likes', []] } },
            commentCount: { $size: { $ifNull: ['$comments', []] } },
          },
        },
        { $sort: sortStage },
        { $skip: skip },
        { $limit: limit },
      ]),
      Post.countDocuments(matchStage),
    ]);

    const populatedPosts = await Post.populate(aggregatedPosts, POPULATE_SPEC);
    const currentUserId = req.user ? req.user._id : null;
    const posts = populatedPosts.map((post) => formatPost(post, currentUserId));
    const totalPages = Math.max(1, Math.ceil(totalPosts / limit));
    const hasNextPage = page < totalPages;

    return res.status(200).json({
      success: true,
      message: 'Posts fetched successfully',
      data: {
        posts,
        currentPage: page,
        totalPages,
        totalPosts,
        hasNextPage,
        pagination: {
          page,
          currentPage: page,
          limit,
          totalPosts,
          totalPages,
          hasNextPage,
          hasMore: hasNextPage,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id
 */
async function getPostById(req, res, next) {
  try {
    if (process.env.DEMO_MODE === 'true') {
      const demoPost = demoStore.findPostById(req.params.id);
      if (!demoPost) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      return res.status(200).json({
        success: true,
        message: 'Post fetched successfully',
        data: {
          post: demoStore.formatPost(demoPost, req.user ? req.user._id : null),
        },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(req.params.id).populate(POPULATE_SPEC);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const currentUserId = req.user ? req.user._id : null;
    return res.status(200).json({
      success: true,
      message: 'Post fetched successfully',
      data: {
        post: formatPost(post, currentUserId),
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id
 */
async function deletePost(req, res, next) {
  try {
    if (process.env.DEMO_MODE === 'true') {
      const demoPost = demoStore.findPostById(req.params.id);
      if (!demoPost) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      if (demoPost.user !== req.user._id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden. Only the post owner can delete this post.',
        });
      }
      demoStore.deletePost(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Post deleted successfully',
        data: { id: req.params.id },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the post owner can delete this post.',
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully',
      data: { id: req.params.id },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/like
 */
async function toggleLike(req, res, next) {
  try {
    if (process.env.DEMO_MODE === 'true') {
      const formatted = demoStore.toggleLike(req.params.id, req.user._id);
      if (!formatted) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      return res.status(200).json({
        success: true,
        message: formatted.isLiked ? 'Post liked' : 'Post unliked',
        data: {
          likeCount: formatted.likeCount,
          isLiked: formatted.isLiked,
          likes: formatted.likes,
          post: formatted,
        },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const existingPost = await Post.findById(req.params.id).select('likes');
    if (!existingPost) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const userIdStr = req.user._id.toString();
    const alreadyLiked = existingPost.likes.some((id) => id.toString() === userIdStr);

    const updateOperation = alreadyLiked
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      updateOperation,
      { new: true }
    ).populate(POPULATE_SPEC);

    const formatted = formatPost(updatedPost, req.user._id);
    return res.status(200).json({
      success: true,
      message: formatted.isLiked ? 'Post liked' : 'Post unliked',
      data: {
        likeCount: formatted.likeCount,
        isLiked: formatted.isLiked,
        likes: formatted.likes,
        post: formatted,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/comments
 */
async function addComment(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    if (process.env.DEMO_MODE === 'true') {
      const result = demoStore.addComment(req.params.id, req.user._id, req.body.text.trim());
      if (!result) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      return res.status(201).json({
        success: true,
        message: 'Comment added successfully',
        data: {
          comment: result.comment,
          commentCount: result.post.commentCount,
          post: result.post,
        },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    post.comments.push({
      user: req.user._id,
      text: req.body.text.trim(),
      createdAt: new Date(),
    });

    await post.save();
    await post.populate(POPULATE_SPEC);

    const formatted = formatPost(post, req.user._id);
    const createdComment = formatted.comments[formatted.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: {
        comment: createdComment,
        commentCount: formatted.commentCount,
        post: formatted,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id/comments
 */
async function getComments(req, res, next) {
  try {
    if (process.env.DEMO_MODE === 'true') {
      const demoPost = demoStore.findPostById(req.params.id);
      if (!demoPost) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      const formatted = demoStore.formatPost(demoPost, req.user ? req.user._id : null);
      return res.status(200).json({
        success: true,
        message: 'Comments fetched successfully',
        data: {
          comments: formatted.comments,
          commentCount: formatted.commentCount,
        },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(req.params.id)
      .select('comments')
      .populate({ path: 'comments.user', select: 'name profileImage' });

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const comments = (post.comments || []).map(formatComment);
    return res.status(200).json({
      success: true,
      message: 'Comments fetched successfully',
      data: {
        comments,
        commentCount: comments.length,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/posts/:id
 */
async function updatePost(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const nextText = typeof req.body.text === 'string' ? req.body.text.trim() : '';

    if (process.env.DEMO_MODE === 'true') {
      const demoPost = demoStore.findPostById(req.params.id);
      if (!demoPost) {
        return res.status(404).json({ success: false, message: 'Post not found.' });
      }
      if (demoPost.user !== req.user._id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden. Only the post owner can edit this post.',
        });
      }
      if (!nextText && !demoPost.image) {
        return res.status(400).json({
          success: false,
          message: 'Post text cannot be empty when there is no image.',
        });
      }
      const updated = demoStore.updatePost(req.params.id, req.user._id, nextText);
      return res.status(200).json({
        success: true,
        message: 'Post updated successfully',
        data: { post: updated },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID.' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the post owner can edit this post.',
      });
    }

    if (!nextText && !post.image) {
      return res.status(400).json({
        success: false,
        message: 'Post text cannot be empty when there is no image.',
      });
    }

    post.text = nextText;
    await post.save();
    await post.populate(POPULATE_SPEC);

    return res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      data: { post: formatPost(post, req.user._id) },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/highlights
 * Computes social points, top contributors, and activity notifications from the posts collection.
 */
async function getHighlights(req, res, next) {
  try {
    const currentUserId = req.user ? req.user._id : null;

    if (process.env.DEMO_MODE === 'true') {
      return res.status(200).json({
        success: true,
        message: 'Social highlights fetched successfully',
        data: demoStore.getHighlights(currentUserId),
      });
    }

    const contributorStats = await Post.aggregate([
      {
        $group: {
          _id: '$user',
          postsCount: { $sum: 1 },
          likesReceived: { $sum: { $size: { $ifNull: ['$likes', []] } } },
          commentsReceived: { $sum: { $size: { $ifNull: ['$comments', []] } } },
        },
      },
      {
        $addFields: {
          points: {
            $add: [
              { $multiply: ['$postsCount', 10] },
              { $multiply: ['$likesReceived', 2] },
              { $multiply: ['$commentsReceived', 5] },
            ],
          },
        },
      },
      { $sort: { points: -1 } },
      { $limit: 5 },
    ]);

    const userIds = contributorStats.map((c) => c._id);
    const userDocs = await User.find({ _id: { $in: userIds } })
      .select('name profileImage')
      .lean();
    const userMap = new Map(userDocs.map((u) => [u._id.toString(), u]));

    const topContributors = contributorStats.map((stat) => {
      const u = userMap.get(stat._id.toString());
      return {
        _id: stat._id.toString(),
        name: u ? u.name : 'Unknown User',
        profileImage: u ? u.profileImage || '' : '',
        postsCount: stat.postsCount,
        likesReceived: stat.likesReceived,
        points: stat.points,
      };
    });

    let myPoints = 0;
    let myPostsCount = 0;
    let myLikesReceived = 0;
    const notifications = [];

    if (currentUserId) {
      const uidStr = currentUserId.toString();
      const myPosts = await Post.find({ user: currentUserId })
        .sort({ updatedAt: -1 })
        .limit(20)
        .populate('likes', 'name profileImage')
        .populate('comments.user', 'name profileImage')
        .lean();

      const allMyStats = await Post.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(uidStr) } },
        {
          $group: {
            _id: '$user',
            postsCount: { $sum: 1 },
            likesReceived: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            commentsReceived: { $sum: { $size: { $ifNull: ['$comments', []] } } },
          },
        },
      ]);

      if (allMyStats[0]) {
        myPostsCount = allMyStats[0].postsCount;
        myLikesReceived = allMyStats[0].likesReceived;
        myPoints =
          allMyStats[0].postsCount * 10 +
          allMyStats[0].likesReceived * 2 +
          allMyStats[0].commentsReceived * 5;
      }

      for (const post of myPosts) {
        const snippet = (post.text || 'your photo post').slice(0, 48);
        for (const liker of post.likes || []) {
          if (!liker || liker._id.toString() === uidStr) continue;
          notifications.push({
            id: `like-${post._id}-${liker._id}`,
            type: 'like',
            actorName: liker.name,
            actorAvatar: liker.profileImage || '',
            postId: post._id.toString(),
            postSnippet: snippet,
            createdAt: post.updatedAt || post.createdAt,
          });
        }
        for (const comment of post.comments || []) {
          if (!comment.user || comment.user._id.toString() === uidStr) continue;
          notifications.push({
            id: `comment-${post._id}-${comment._id}`,
            type: 'comment',
            actorName: comment.user.name,
            actorAvatar: comment.user.profileImage || '',
            postId: post._id.toString(),
            postSnippet: comment.text.slice(0, 48),
            createdAt: comment.createdAt,
          });
        }
      }

      notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      message: 'Social highlights fetched successfully',
      data: {
        myPoints,
        myPostsCount,
        myLikesReceived,
        topContributors,
        notifications: notifications.slice(0, 10),
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id/comments/:commentId
 */
async function deleteComment(req, res, next) {
  try {
    const { id: postId, commentId } = req.params;

    if (process.env.DEMO_MODE === 'true') {
      const result = demoStore.deleteComment(postId, commentId, req.user._id);
      if (result.status !== 200) {
        return res.status(result.status).json({ success: false, message: result.message });
      }
      return res.status(200).json({
        success: true,
        message: 'Comment deleted successfully',
        data: { post: result.post },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(postId) || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ success: false, message: 'Invalid post or comment ID.' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found.' });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }

    const currentUserIdStr = req.user._id.toString();
    if (
      comment.user.toString() !== currentUserIdStr &&
      post.user.toString() !== currentUserIdStr
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot delete this comment.',
      });
    }

    comment.deleteOne();
    await post.save();
    await post.populate(POPULATE_SPEC);

    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
      data: { post: formatPost(post, req.user._id) },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  getHighlights,
  toggleLike,
  addComment,
  getComments,
  deleteComment,
};
