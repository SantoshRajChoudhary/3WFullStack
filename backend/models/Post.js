const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    text: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'posts',
  }
);

postSchema.index({ createdAt: -1 });

postSchema.pre('validate', function validatePostContent(next) {
  const hasText = Boolean(this.text && this.text.trim().length > 0);
  const hasImage = Boolean(this.image && this.image.trim().length > 0);

  if (!hasText && !hasImage) {
    this.invalidate('text', 'At least one of text or image is required.');
  }

  if (hasImage && this.image.trim().startsWith('data:')) {
    this.invalidate('image', 'Binary/base64 image data cannot be stored in MongoDB. Upload via Cloudinary.');
  }

  next();
});

module.exports = mongoose.model('Post', postSchema);
