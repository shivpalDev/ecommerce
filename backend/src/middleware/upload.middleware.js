const multer = require('multer');
const { AppError } = require('./error.middleware');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError('Only JPEG, PNG, WEBP, and GIF images are allowed', 400),
        false
      );
    }
    return cb(null, true);
  },
});

module.exports = upload;
