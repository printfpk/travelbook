import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { STEPS } from './constants/albums';
import { STEP_TRANSITION } from './components/StepControls';
import ProgressIndicator from './components/ProgressIndicator';
import WelcomeScreen from './components/WelcomeScreen';
import NameStep from './components/NameStep';
import PhoneStep from './components/PhoneStep';
import PhotoUploadStep from './components/PhotoUploadStep';
import AlbumSelectionStep from './components/AlbumSelectionStep';
import AddressStep from './components/AddressStep';
import PaymentStep from './components/PaymentStep';
import ConfirmationStep from './components/ConfirmationStep';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const INITIAL_ORDER_DATA = {
  name: '',
  phone: '',
  email: '',
  album: 'Signature',
  price: 1499,
  photos: [],
  address: '',
  city: '',
  state: '',
  pin: '',
  note: '',
  proof: null,
  qty: 1,
};

const createPhotoItem = (file) => ({
  id:
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
  file,
  previewUrl: URL.createObjectURL(file),
});

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  return response.json();
}

async function uploadToCloudinaryDirect({
  file,
  cloudName,
  apiKey,
  timestamp,
  folder,
  signature,
}) {
  const body = new FormData();
  body.append('file', file);
  body.append('api_key', apiKey);
  body.append('timestamp', String(timestamp));
  body.append('folder', folder);
  body.append('signature', signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body }
  );

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result?.error?.message || 'Cloudinary image upload failed.');
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    originalName: file.name,
    mimeType: file.type,
    bytes: result.bytes ?? file.size,
  };
}

export default function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState(INITIAL_ORDER_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const photosRef = useRef(data.photos);
  photosRef.current = data.photos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const goToStep = (stepIndex) => {
    setSubmitError('');
    setCurrentStep(stepIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateFields = (patch) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleAddPhotos = (files) => {
    const newItems = files.map(createPhotoItem);
    setData((prev) => ({
      ...prev,
      photos: [...prev.photos, ...newItems],
    }));
  };

  const handleRemovePhoto = (id) => {
    setData((prev) => {
      const target = prev.photos.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return {
        ...prev,
        photos: prev.photos.filter((p) => p.id !== id),
      };
    });
  };

  const submitMultipartOrder = async () => {
    setSubmitStatus('Uploading photos...');
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('phone', data.phone);
    formData.append('email', data.email);
    formData.append('album', data.album);
    formData.append('price', String(data.price));
    formData.append('qty', String(data.qty));
    formData.append('address', data.address);
    formData.append('city', data.city);
    formData.append('state', data.state);
    formData.append('pin', data.pin);
    formData.append('note', data.note);

    data.photos.forEach((item) => {
      formData.append('photos', item.file);
    });

    if (data.proof) {
      formData.append('paymentScreenshot', data.proof);
    }

    return fetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      body: formData,
    });
  };

  const submitCloudinaryOrder = async (sig) => {
    const uploadedPhotos = [];
    for (let i = 0; i < data.photos.length; i += 1) {
      setSubmitStatus(`Uploading photos (${i + 1}/${data.photos.length})...`);
      const uploaded = await uploadToCloudinaryDirect({
        file: data.photos[i].file,
        cloudName: sig.cloudName,
        apiKey: sig.apiKey,
        timestamp: sig.timestamp,
        folder: sig.photosFolder,
        signature: sig.photosSignature,
      });
      uploadedPhotos.push(uploaded);
    }

    setSubmitStatus('Uploading payment proof...');
    const uploadedProof = await uploadToCloudinaryDirect({
      file: data.proof,
      cloudName: sig.cloudName,
      apiKey: sig.apiKey,
      timestamp: sig.timestamp,
      folder: sig.paymentFolder,
      signature: sig.paymentSignature,
    });

    setSubmitStatus('Saving your order...');
    return fetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: sig.orderNumber,
        name: data.name,
        phone: data.phone,
        email: data.email,
        album: data.album,
        qty: data.qty,
        address: data.address,
        city: data.city,
        state: data.state,
        pin: data.pin,
        note: data.note,
        photos: uploadedPhotos,
        paymentScreenshot: uploadedProof,
      }),
    });
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setSubmitStatus('Preparing your order...');
    setSubmitError('');

    try {
      const sigRes = await fetch(`${API_BASE}/api/upload-signature`, {
        method: 'POST',
      });
      const sigPayload = await parseJsonSafe(sigRes);

      if (!sigPayload && sigRes.ok) {
        setSubmitError(
          'The order API returned an unexpected response. Set VITE_API_BASE_URL to your backend URL and redeploy the frontend.'
        );
        return;
      }

      if (sigRes.status === 404) {
        setSubmitError(
          'Order API (/api/upload-signature) returned 404. Set VITE_API_BASE_URL to your backend URL and redeploy the frontend.'
        );
        return;
      }

      if (sigRes.status === 503 || sigPayload?.code === 'CONFIG_MISSING') {
        setSubmitError(
          sigPayload?.message ||
            'Order was not saved: backend is missing MONGODB_URI or Cloudinary credentials.'
        );
        return;
      }

      if (!sigRes.ok) {
        setSubmitError(
          sigPayload?.message ||
            'Unable to prepare order upload right now. Please try again.'
        );
        return;
      }

      const orderRes =
        sigPayload?.mode === 'cloudinary'
          ? await submitCloudinaryOrder(sigPayload)
          : await submitMultipartOrder();

      const payload = await parseJsonSafe(orderRes);

      if (!payload && orderRes.ok) {
        setSubmitError(
          'The order API returned an unexpected response. Check VITE_API_BASE_URL and the backend deployment.'
        );
        return;
      }

      if (orderRes.ok && payload?.persisted) {
        setOrderResult(payload);
        goToStep(7);
        return;
      }

      if (orderRes.status === 404) {
        setSubmitError(
          'Order API (/api/orders) returned 404. Set VITE_API_BASE_URL to your backend URL.'
        );
        return;
      }

      setSubmitError(
        payload?.message ||
          'Unable to save your order to MongoDB right now. Please try again.'
      );
    } catch (error) {
      if (error instanceof TypeError) {
        setSubmitError(
          'Could not reach the order API. Check VITE_API_BASE_URL and the backend CORS configuration, then try again.'
        );
        return;
      }

      setSubmitError(
        error?.message ||
          'Unable to place your order right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
      setSubmitStatus('');
    }
  };

  const handleRestart = () => {
    data.photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setData(INITIAL_ORDER_DATA);
    setOrderResult(null);
    setSubmitError('');
    setSubmitStatus('');
    goToStep(0);
  };

  const renderStep = () => {
    switch (STEPS[currentStep]) {
      case 'intro':
        return <WelcomeScreen onStart={() => goToStep(1)} />;
      case 'name':
        return (
          <NameStep
            value={data.name}
            onChange={(name) => updateFields({ name })}
            onNext={() => goToStep(2)}
            onBack={() => goToStep(0)}
          />
        );
      case 'phone':
        return (
          <PhoneStep
            value={data.phone}
            onChange={(phone) => updateFields({ phone })}
            onNext={() => goToStep(3)}
            onBack={() => goToStep(1)}
          />
        );
      case 'photos':
        return (
          <PhotoUploadStep
            photos={data.photos}
            onAddPhotos={handleAddPhotos}
            onRemovePhoto={handleRemovePhoto}
            onNext={() => goToStep(4)}
            onBack={() => goToStep(2)}
          />
        );
      case 'album':
        return (
          <AlbumSelectionStep
            selectedAlbum={data.album}
            onSelect={(album) =>
              updateFields({ album: album.name, price: album.price })
            }
            onNext={() => goToStep(5)}
            onBack={() => goToStep(3)}
          />
        );
      case 'address':
        return (
          <AddressStep
            data={data}
            onUpdate={updateFields}
            onNext={() => goToStep(6)}
            onBack={() => goToStep(4)}
          />
        );
      case 'payment':
        return (
          <PaymentStep
            album={data.album}
            price={data.price}
            proof={data.proof}
            submitting={submitting}
            submitStatus={submitStatus}
            submitError={submitError}
            onSelectProof={(proof) => updateFields({ proof })}
            onPlaceOrder={handlePlaceOrder}
            onBack={() => goToStep(5)}
          />
        );
      case 'done':
        return (
          <ConfirmationStep
            name={data.name}
            album={data.album}
            photoCount={data.photos.length}
            price={data.price}
            city={data.city}
            state={data.state}
            orderResult={orderResult}
            onRestart={handleRestart}
          />
        );
      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={STEPS.length}
      />

      <main className="shell">
        <div className="stage" id="stage">
          <AnimatePresence mode="wait">
            <motion.div
              key={STEPS[currentStep]}
              style={{ width: '100%' }}
              initial={STEP_TRANSITION.initial}
              animate={STEP_TRANSITION.animate}
              exit={STEP_TRANSITION.exit}
              transition={STEP_TRANSITION.transition}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <div className="bottom-note">A keepsake, made from your moments.</div>
    </MotionConfig>
  );
}
