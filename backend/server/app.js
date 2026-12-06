import 'dotenv/config';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import mongoose from 'mongoose';
import Order from './models/Order.js';
import {
  createUploadSignature,
  isCloudinaryConfigured,
  isValidCloudinaryUrl,
  uploadImageFile,
} from './services/storage.js';

const ALBUM_PRICES = {
  Classic: 999,
  Signature: 1499,
  Heirloom: 2299,
};

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : true;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

if (process.env.ALLOW_LOCAL_STORAGE === 'true') {
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'server', 'uploads'))
  );
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 60,
  },
});

const maybeParseMultipart = (req, res, next) => {
  if (req.is('multipart/form-data')) {
    return upload.fields([
      { name: 'photos', maxCount: 50 },
      { name: 'paymentScreenshot', maxCount: 1 },
    ])(req, res, next);
  }
  return next();
};

export function getMissingConfig() {
  const missing = [];
  if (!process.env.MONGODB_URI) {
    missing.push('MONGODB_URI');
  }
  if (!isCloudinaryConfigured() && process.env.ALLOW_LOCAL_STORAGE !== 'true') {
    missing.push(
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET'
    );
  }
  return missing;
}

let mongoConnectPromise = null;

async function ensureMongoConnected() {
  if (mongoose.connection.readyState === 1) return;
  if (!mongoConnectPromise) {
    mongoConnectPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        mongoConnectPromise = null;
        throw err;
      });
  }
  await mongoConnectPromise;
}

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `MOM-${stamp}-${rand}`;
}

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'moments-backend' });
});

app.get('/api/health', async (_req, res) => {
  const missing = getMissingConfig();
  let mongodbConnected = false;
  if (process.env.MONGODB_URI) {
    try {
      await ensureMongoConnected();
      mongodbConnected = true;
    } catch (error) {
      console.error('MongoDB health check failed:', error);
    }
  }

  const ok = missing.length === 0 && mongodbConnected;
  res.status(ok ? 200 : 503).json({
    ok,
    mongodbConfigured: Boolean(process.env.MONGODB_URI),
    mongodbConnected,
    cloudinaryConfigured: isCloudinaryConfigured(),
    localStorageFallback: process.env.ALLOW_LOCAL_STORAGE === 'true',
    uploadMode: isCloudinaryConfigured() ? 'cloudinary-direct' : 'multipart',
    missing,
    ...(!mongodbConnected && process.env.MONGODB_URI
      ? { message: 'MongoDB connection failed. Check the backend logs and MongoDB network access.' }
      : {}),
  });
});

app.post('/api/upload-signature', (_req, res) => {
  const missing = getMissingConfig();
  if (missing.length > 0) {
    return res.status(503).json({
      persisted: false,
      code: 'CONFIG_MISSING',
      missing,
      message: `Backend storage/database configuration missing: ${missing.join(', ')}.`,
    });
  }

  if (!isCloudinaryConfigured()) {
    return res.json({ mode: 'multipart' });
  }

  const orderNumber = generateOrderNumber();
  const timestamp = Math.floor(Date.now() / 1000);
  const photosFolder = `moments/orders/${orderNumber}/photos`;
  const paymentFolder = `moments/orders/${orderNumber}/payment`;

  return res.json({
    mode: 'cloudinary',
    orderNumber,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    timestamp,
    photosFolder,
    photosSignature: createUploadSignature({ folder: photosFolder, timestamp }),
    paymentFolder,
    paymentSignature: createUploadSignature({ folder: paymentFolder, timestamp }),
  });
});

app.post('/api/orders', maybeParseMultipart, async (req, res) => {
  const missing = getMissingConfig();
  if (missing.length > 0) {
    return res.status(503).json({
      persisted: false,
      code: 'CONFIG_MISSING',
      missing,
      message: `Backend storage/database configuration missing: ${missing.join(', ')}.`,
    });
  }

  try {
    await ensureMongoConnected();

    const {
      orderNumber: providedOrderNumber = '',
      name = '',
      phone = '',
      email = '',
      album = 'Signature',
      address = '',
      city = '',
      state = '',
      pin = '',
      note = '',
    } = req.body || {};

    if (!String(name).trim()) {
      return res.status(400).json({ message: 'Customer name is required.' });
    }
    if (String(phone).replace(/\D/g, '').length < 10) {
      return res
        .status(400)
        .json({ message: 'Valid mobile number is required.' });
    }
    if (!ALBUM_PRICES[album]) {
      return res.status(400).json({ message: 'Invalid album selection.' });
    }
    if (
      !String(address).trim() ||
      !String(city).trim() ||
      !String(state).trim() ||
      !String(pin).trim()
    ) {
      return res
        .status(400)
        .json({ message: 'Complete delivery address is required.' });
    }

    const isMultipart = req.is('multipart/form-data');
    const orderNumber =
      String(providedOrderNumber).trim() || generateOrderNumber();

    let uploadedPhotos = [];
    let uploadedProof = null;
    let storageProvider = 'cloudinary';

    if (isMultipart) {
      const photoFiles = req.files?.photos || [];
      const proofFile = req.files?.paymentScreenshot?.[0];

      if (!photoFiles.length) {
        return res
          .status(400)
          .json({ message: 'At least one photo is required.' });
      }
      if (!proofFile) {
        return res
          .status(400)
          .json({ message: 'Payment screenshot is required.' });
      }

      [uploadedPhotos, uploadedProof] = await Promise.all([
        Promise.all(
          photoFiles.map((file) =>
            uploadImageFile(file, `orders/${orderNumber}/photos`)
          )
        ),
        uploadImageFile(proofFile, `orders/${orderNumber}/payment`),
      ]);
      storageProvider = isCloudinaryConfigured() ? 'cloudinary' : 'local';
    } else {
      const rawPhotos = Array.isArray(req.body?.photos) ? req.body.photos : [];
      const rawProof = req.body?.paymentScreenshot || null;

      if (!rawPhotos.length) {
        return res
          .status(400)
          .json({ message: 'At least one photo is required.' });
      }
      if (!rawProof?.url) {
        return res
          .status(400)
          .json({ message: 'Payment screenshot is required.' });
      }

      const allUrlsValid =
        rawPhotos.every((p) => isValidCloudinaryUrl(p?.url)) &&
        isValidCloudinaryUrl(rawProof.url);

      if (!allUrlsValid) {
        return res.status(400).json({
          message: 'Invalid uploaded image URL.',
        });
      }

      uploadedPhotos = rawPhotos.map((p) => ({
        url: p.url,
        publicId: String(p.publicId || ''),
        originalName: String(p.originalName || ''),
        mimeType: String(p.mimeType || ''),
        bytes: Number(p.bytes) || 0,
      }));

      uploadedProof = {
        url: rawProof.url,
        publicId: String(rawProof.publicId || ''),
        originalName: String(rawProof.originalName || ''),
        mimeType: String(rawProof.mimeType || ''),
        bytes: Number(rawProof.bytes) || 0,
      };
      storageProvider = 'cloudinary';
    }

    const order = await Order.create({
      orderNumber,
      customerName: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email).trim(),
      album,
      qty: 1,
      price: ALBUM_PRICES[album],
      photos: uploadedPhotos,
      shippingAddress: {
        address: String(address).trim(),
        city: String(city).trim(),
        state: String(state).trim(),
        pin: String(pin).trim(),
        note: String(note).trim(),
      },
      paymentScreenshot: uploadedProof,
      paymentStatus: 'pending_verification',
      storageProvider,
    });

    return res.status(201).json({
      persisted: true,
      orderNumber: order.orderNumber,
      storageProvider,
      paymentStatus: order.paymentStatus,
    });
  } catch (error) {
    console.error('Order creation failed:', error);
    const isConnectionError =
      error?.name === 'MongooseServerSelectionError' ||
      error?.name === 'MongoServerError' ||
      error?.message?.toLowerCase().includes('connect');
    return res.status(500).json({
      persisted: false,
      message: isConnectionError
        ? 'Database connection failed. Check MONGODB_URI and allow 0.0.0.0/0 in MongoDB Atlas Network Access.'
        : 'Failed to save order. Please try again.',
    });
  }
});

app.get('/api/orders', async (req, res) => {
  const adminToken = process.env.ADMIN_TOKEN;
  if (!adminToken) {
    return res.status(503).json({
      message: 'ADMIN_TOKEN is not configured on the server.',
    });
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader !== `Bearer ${adminToken}`) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }

  if (!process.env.MONGODB_URI) {
    return res.status(503).json({ message: 'MONGODB_URI is not configured.' });
  }

  try {
    await ensureMongoConnected();
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ orders });
  } catch (error) {
    console.error('Failed to list orders:', error);
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

export default app;

