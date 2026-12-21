const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const { configureCloudinary, uploadBufferToCloudinary } = require('../config/cloudinary');
const User = require('../models/User');
const demoStore = require('../utils/demoStore');
const generateToken = require('../utils/generateToken');

function sanitizeUser(user) {
  return {
    _id: user._id.toString(),
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    profileImage: user.profileImage || '',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function getValidationError(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errors.array()[0].msg;
  }
  return null;
}

/**
 * POST /api/auth/signup
 */
async function signup(req, res, next) {
  try {
    const validationMsg = getValidationError(req);
    if (validationMsg) {
      return res.status(400).json({ success: false, message: validationMsg });
    }

    const name = (req.body.name || req.body.fullName || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    const isDemo = process.env.DEMO_MODE === 'true';

    const existingUser = isDemo
      ? demoStore.findUserByEmail(email)
      : await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    let profileImage = '';
    if (req.file) {
      if (isDemo && !configureCloudinary()) {
        profileImage = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      } else {
        const uploadResult = await uploadBufferToCloudinary(
          req.file.buffer,
          '3w-social/avatars'
        );
        profileImage = uploadResult.secure_url;
      }
    } else if (
      typeof req.body.profileImage === 'string' &&
      /^https?:\/\/.+/i.test(req.body.profileImage.trim())
    ) {
      profileImage = req.body.profileImage.trim();
    }

    const user = isDemo
      ? await demoStore.createUser({ name, email, password, profileImage })
      : await User.create({
          name,
          email,
          password,
          profileImage,
        });

    const token = generateToken(user._id.toString());
    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const validationMsg = getValidationError(req);
    if (validationMsg) {
      return res.status(400).json({ success: false, message: validationMsg });
    }

    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    const isDemo = process.env.DEMO_MODE === 'true';

    const user = isDemo
      ? demoStore.findUserByEmail(email)
      : await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = isDemo
      ? await bcrypt.compare(password, user.password)
      : await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id.toString());
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 */
function getMe(req, res) {
  return res.status(200).json({
    success: true,
    message: 'User profile fetched successfully',
    data: {
      user: sanitizeUser(req.user),
    },
  });
}

/**
 * PATCH /api/auth/profile
 */
async function updateProfile(req, res, next) {
  try {
    const validationMsg = getValidationError(req);
    if (validationMsg) {
      return res.status(400).json({ success: false, message: validationMsg });
    }

    const isDemo = process.env.DEMO_MODE === 'true';
    const nextName =
      typeof req.body.name === 'string' && req.body.name.trim()
        ? req.body.name.trim()
        : req.user.name;

    let nextProfileImage = req.user.profileImage || '';
    if (req.file) {
      if (isDemo && !configureCloudinary()) {
        nextProfileImage = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      } else {
        const uploadResult = await uploadBufferToCloudinary(
          req.file.buffer,
          '3w-social/avatars'
        );
        nextProfileImage = uploadResult.secure_url;
      }
    } else if (req.body.removeImage === 'true') {
      nextProfileImage = '';
    }

    let updatedUser;
    if (isDemo) {
      updatedUser = demoStore.updateUserProfile(req.user._id, {
        name: nextName,
        profileImage: nextProfileImage,
      });
    } else {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        { name: nextName, profileImage: nextProfileImage },
        { new: true, runValidators: true }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: sanitizeUser(updatedUser),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  signup,
  login,
  getMe,
  updateProfile,
};
