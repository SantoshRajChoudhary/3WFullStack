const { v2: cloudinary } = require('cloudinary');

function configureCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET ||
    CLOUDINARY_CLOUD_NAME === 'your_cloud_name' ||
    CLOUDINARY_API_KEY === 'your_api_key' ||
    CLOUDINARY_API_SECRET === 'your_api_secret'
  ) {
    return false;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  return true;
}

/**
 * Streams an in-memory Multer file buffer to Cloudinary and returns the upload result.
 */
function uploadBufferToCloudinary(buffer, folder = '3w-social/posts') {
  return new Promise((resolve, reject) => {
    if (!configureCloudinary()) {
      const error = new Error(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.'
      );
      error.statusCode = 500;
      reject(error);
      return;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
}

module.exports = {
  cloudinary,
  configureCloudinary,
  uploadBufferToCloudinary,
};
