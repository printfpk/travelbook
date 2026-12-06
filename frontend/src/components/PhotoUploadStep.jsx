import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  APPLE_EASE,
  BackButton,
  COPY_STAGGER,
  InlineError,
  PrimaryButton,
} from './StepControls';

const isImageFile = (file) =>
  file.type.startsWith('image/') ||
  /\.(heic|heif|jpg|jpeg|png|webp|gif|avif)$/i.test(file.name);

export default function PhotoUploadStep({
  photos,
  onAddPhotos,
  onRemovePhoto,
  onNext,
  onBack,
}) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = (fileList) => {
    const validFiles = Array.from(fileList || []).filter(isImageFile);
    if (!validFiles.length) {
      setError('Please select valid image files (JPG, PNG, HEIC, WEBP).');
      return;
    }
    setError('');
    onAddPhotos(validFiles);
  };

  const handleContinue = () => {
    if (!photos.length) {
      setError('Choose at least one photo to continue.');
      return;
    }
    onNext();
  };

  return (
    <div className="step-screen">
      <motion.div
        className="kicker"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0}
      >
        The good stuff
      </motion.div>

      <motion.h1
        className="headline"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.05}
      >
        Choose the moments
        <br />
        <span className="soft">you want to keep.</span>
      </motion.h1>

      <motion.p
        className="sub"
        variants={COPY_STAGGER}
        initial="hidden"
        animate="show"
        custom={0.1}
      >
        Pick your favorite photos. We&apos;ll bring them together into something
        lovely.
      </motion.p>

      <motion.div
        className="answer-area"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, delay: 0.14, ease: APPLE_EASE }}
      >
        <label
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          htmlFor="photos"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              document.getElementById('photos')?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
        >
          <div className="drop-icon" aria-hidden="true">
            ＋
          </div>
          <strong>
            {photos.length ? 'Add a few more memories' : 'Choose your photos'}
          </strong>
          <p>
            Select multiple at once (hold Ctrl / drag box) or drop files here ·
            JPG, PNG, HEIC
          </p>
          <input
            id="photos"
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const selected = Array.from(e.target.files || []);
              e.target.value = '';
              if (selected.length) {
                handleFiles(selected);
              }
            }}
          />
        </label>

        <AnimatePresence>
          {photos.length > 0 && (
            <motion.div
              className="thumbs"
              id="thumbs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AnimatePresence>
                {photos.map((photo) => (
                  <motion.div
                    key={photo.id}
                    layout
                    className="thumb-wrap"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.72 }}
                    transition={{ duration: 0.3, ease: APPLE_EASE }}
                  >
                    <img
                      className="thumb"
                      src={photo.previewUrl}
                      alt={photo.file.name}
                    />
                    <button
                      type="button"
                      className="thumb-remove"
                      onClick={() => onRemovePhoto(photo.id)}
                      aria-label={`Remove ${photo.file.name}`}
                      title="Remove photo"
                    >
                      ×
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <InlineError id="photos-error" message={error} />

        <PrimaryButton className="continue" onClick={handleContinue}>
          <span>{photos.length ? 'Looks good' : 'Continue'}</span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </PrimaryButton>

        <div className="input-note" aria-live="polite">
          {photos.length
            ? `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} selected`
            : 'You can select multiple photos at once'}
        </div>
      </motion.div>

      <BackButton onClick={onBack} />
    </div>
  );
}

