import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export function createUploadSignature({ folder, timestamp }) {
  configureCloudinary();
  return cloudinary.utils.api_sign_request(
    { folder, timestamp },
    process.env.CLOUDINARY_API_SECRET
  );
}

export function isValidCloudinaryUrl(url) {
  if (typeof url !== 'string') return false;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'res.cloudinary.com' &&
      parsed.pathname.startsWith(`/${cloudName}/`)
    );
  } catch {
    return false;
  }
}

function uploadBufferToCloudinary(file, folder) {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
          mimeType: file.mimetype,
          bytes: result.bytes ?? file.size,
        });
      }
    );

    stream.end(file.buffer);
  });
}

async function saveBufferLocally(file, folder) {
  const safeBase = path
    .basename(file.originalname || 'image')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  const fileName = `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}`;
  const targetDir = path.resolve(process.cwd(), 'server', 'uploads', folder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, fileName), file.buffer);

  return {
    url: `/uploads/${folder}/${fileName}`,
    publicId: `${folder}/${fileName}`,
    originalName: file.originalname,
    mimeType: file.mimetype,
    bytes: file.size,
  };
}

export async function uploadImageFile(file, folder) {
  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(file, `moments/${folder}`);
  }

  if (process.env.ALLOW_LOCAL_STORAGE === 'true') {
    return saveBufferLocally(file, folder);
  }

  throw new Error('Image storage provider is not configured.');
}
