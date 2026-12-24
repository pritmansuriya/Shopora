import multer from "multer";
import { configureCloudinary } from "../config/cloudinary.js";

const storage = {
  _handleFile(req, file, callback) {
    let completed = false;
    const complete = (error, fileInfo) => {
      if (completed) return;
      completed = true;
      callback(error, fileInfo);
    };

    try {
      const cloudinary = configureCloudinary();
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "shopora/products",
          resource_type: "image",
        },
        (error, result) => {
          if (error) {
            complete(error);
            return;
          }

          if (!result?.secure_url || !result.public_id) {
            complete(new Error("Cloudinary returned incomplete image details."));
            return;
          }

          complete(null, {
            filename: result.public_id,
            path: result.secure_url,
            publicId: result.public_id,
            size: result.bytes,
          });
        },
      );

      file.stream.on("error", complete);
      uploadStream.on("error", complete);
      file.stream.pipe(uploadStream);
    } catch (error) {
      complete(error);
    }
  },

  _removeFile(req, file, callback) {
    if (!file.publicId) {
      callback(null);
      return;
    }

    try {
      configureCloudinary()
        .uploader.destroy(file.publicId, { resource_type: "image" })
        .then((result) => {
          if (result.result === "ok" || result.result === "not found") {
            callback(null);
            return;
          }

          callback(
            new Error(`Cloudinary image deletion failed: ${result.result}`),
          );
        })
        .catch(callback);
    } catch (error) {
      callback(error);
    }
  },
};

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG and WEBP images are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export default upload;
