import multer from 'multer';

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

export const receiveProfileAvatar = (req, res, next) => {
  avatarUpload.single('avatar')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: {
          code: 'PROFILE_AVATAR_TOO_LARGE',
          message: 'Avatar must be 2 MB or smaller.',
        },
      });
    }
    return next(error);
  });
};
