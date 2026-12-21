const express = require('express');
const { body } = require('express-validator');
const {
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
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

const createPostValidation = [
  body('text')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Post text must be a string.')
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Post text cannot exceed 2000 characters.'),
];

const commentValidation = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Comment text is required.')
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters.'),
];

router.post('/', protect, upload.single('image'), createPostValidation, createPost);
router.get('/', optionalAuth, getPosts);
router.get('/highlights', optionalAuth, getHighlights);
router.get('/:id', optionalAuth, getPostById);
router.patch('/:id', protect, createPostValidation, updatePost);
router.delete('/:id', protect, deletePost);

router.post('/:id/like', protect, toggleLike);

router.post('/:id/comments', protect, commentValidation, addComment);
router.get('/:id/comments', optionalAuth, getComments);
router.delete('/:id/comments/:commentId', protect, deleteComment);

module.exports = router;
