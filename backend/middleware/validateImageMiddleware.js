const sharp = require("sharp");

const validateImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next();
    }

    const allowedFormats = ["jpeg", "png", "webp"];

    for (const file of req.files) {
      const metadata = await sharp(file.buffer).metadata();

      if (!allowedFormats.includes(metadata.format)) {
        throw new Error(
          "Only genuine JPG, PNG and WEBP images are allowed."
        );
      }

      if (!metadata.width || !metadata.height) {
        throw new Error("Invalid image dimensions.");
      }

      if (metadata.width > 6000 || metadata.height > 6000) {
        throw new Error("Image dimensions are too large.");
      }
    }

    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Invalid image upload",
    });
  }
};

module.exports = validateImages;