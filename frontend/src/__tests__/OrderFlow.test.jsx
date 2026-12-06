import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import App from '../App.jsx';

describe('Moments Photo Album Order Flow', () => {
  let objectUrlCounter = 0;

  beforeEach(() => {
    objectUrlCounter = 0;
    window.scrollTo = vi.fn();
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('no-preference'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    globalThis.URL.createObjectURL = vi.fn(
      () => `blob:mock-${++objectUrlCounter}`
    );
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('guides the customer through all 8 steps, preserves back navigation, photos, album price, and payment screenshot', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        persisted: false,
        code: 'CONFIG_MISSING',
        message: 'Preview mode — configure MONGODB_URI and Cloudinary.',
      }),
    });

    render(<App />);

    // Step 0: WelcomeScreen
    expect(screen.getByText('A little beginning')).toBeInTheDocument();
    expect(screen.getByText(/Your memories/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Just a few steps · About 2 minutes/i)
    ).toBeInTheDocument();
    expect(document.querySelectorAll('.memory-card')).toHaveLength(3);

    fireEvent.click(
      screen.getByRole('button', { name: /Let's make your album/i })
    );

    // Step 1: NameStep
    const nameInput = await screen.findByPlaceholderText(
      'Your name',
      {},
      { timeout: 3000 }
    );
    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter your name'
    );

    fireEvent.change(nameInput, { target: { value: 'Aarav Mehta' } });
    fireEvent.submit(nameInput.closest('form'));

    // Step 2: PhoneStep
    await screen.findByPlaceholderText('+91 98765 43210', {}, { timeout: 3000 });
    expect(screen.getByText('Step 2 of 6')).toBeInTheDocument();

    // Back navigation preserves name
    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    const returnedNameInput = await screen.findByPlaceholderText(
      'Your name',
      {},
      { timeout: 3000 }
    );
    expect(returnedNameInput).toHaveValue('Aarav Mehta');
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    const phoneInputAgain = await screen.findByPlaceholderText(
      '+91 98765 43210',
      {},
      { timeout: 3000 }
    );
    fireEvent.change(phoneInputAgain, { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: /That's me/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid mobile number'
    );

    fireEvent.change(phoneInputAgain, { target: { value: '+91 98765 43210' } });
    fireEvent.click(screen.getByRole('button', { name: /That's me/i }));

    // Step 3: PhotoUploadStep
    await screen.findByText(/Choose the moments/i, {}, { timeout: 3000 });
    expect(screen.getByText('Step 3 of 6')).toBeInTheDocument();

    const fileInput = document.getElementById('photos');
    expect(fileInput.multiple).toBe(true);
    const photo1 = new File(['img1'], 'beach.jpg', { type: 'image/jpeg' });
    const photo2 = new File(['img2'], 'sunset.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [photo1, photo2] } });

    expect(screen.getByText('2 photos selected')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Looks good/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove beach.jpg' }));
    await waitFor(() => {
      expect(screen.getByText('1 photo selected')).toBeInTheDocument();
    });

    const photo3 = new File(['img3'], 'mountain.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [photo3] } });
    expect(screen.getByText('2 photos selected')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Looks good/i }));

    // Step 4: AlbumSelectionStep
    await screen.findByText(/kind of keepsake/i, {}, { timeout: 3000 });
    expect(screen.getByText('Step 4 of 6')).toBeInTheDocument();

    expect(
      screen.getByRole('radio', { name: /Signature/i })
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('button', { name: /Make it signature/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Classic/i }));
    expect(
      screen.getByRole('button', { name: /Make it classic/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: /Heirloom/i }));
    expect(
      screen.getByRole('button', { name: /Make it heirloom/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back/i }));
    await screen.findByText('2 photos selected', {}, { timeout: 3000 });
    fireEvent.click(screen.getByRole('button', { name: /Looks good/i }));

    await screen.findByRole(
      'button',
      { name: /Make it heirloom/i },
      { timeout: 3000 }
    );
    fireEvent.click(screen.getByRole('button', { name: /Make it heirloom/i }));

    // Step 5: AddressStep
    const addressInput = await screen.findByPlaceholderText(
      'House, street and area',
      {},
      { timeout: 3000 }
    );
    expect(screen.getByText('Step 5 of 6')).toBeInTheDocument();

    fireEvent.change(addressInput, {
      target: { value: '42 Indiranagar 100ft Rd' },
    });
    fireEvent.change(screen.getByPlaceholderText('City'), {
      target: { value: 'Bengaluru' },
    });
    fireEvent.change(screen.getByPlaceholderText('State'), {
      target: { value: 'Karnataka' },
    });
    fireEvent.change(screen.getByPlaceholderText('PIN code'), {
      target: { value: '560038' },
    });
    fireEvent.change(screen.getByPlaceholderText('Email (optional)'), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(
      screen.getByPlaceholderText('Any special notes? (optional)'),
      { target: { value: 'Ring bell twice' } }
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Continue to payment/i })
    );

    // Step 6: PaymentStep
    await screen.findByText(/Make it official/i, {}, { timeout: 3000 });
    expect(screen.getByText('Step 6 of 6')).toBeInTheDocument();
    expect(screen.getByText('9090578237@slc')).toBeInTheDocument();
    expect(
      screen.getByAltText('UPI QR code for 9090578237@slc')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '7978239590' })).toHaveAttribute(
      'href',
      'tel:7978239590'
    );
    expect(screen.getByText('Heirloom album × 1')).toBeInTheDocument();
    expect(screen.getByText('₹2,299')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Place my order/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please upload your payment screenshot.'
    );

    const proofFile = new File(['proof'], 'payment-proof.png', {
      type: 'image/png',
    });
    fireEvent.change(document.getElementById('proof'), {
      target: { files: [proofFile] },
    });
    expect(screen.getByText('payment-proof.png')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Place my order/i }));

    // When backend configuration is missing, PaymentStep shows clear error instead of fake confirmation
    expect(
      await screen.findByText(
        /configure MONGODB_URI and Cloudinary/i,
        {},
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/Thank you, Aarav Mehta\./i)).not.toBeInTheDocument();
  }, 15000);

  it('uploads photos and payment screenshot directly to Cloudinary when signed upload is enabled', async () => {
    const fetchMock = vi.fn(async (url, options) => {
      if (url === '/api/upload-signature') {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            mode: 'cloudinary',
            orderNumber: 'MOM-TEST-01',
            cloudName: 'demo-cloud',
            apiKey: 'demo-key',
            timestamp: 1700000000,
            photosFolder: 'moments/orders/MOM-TEST-01/photos',
            photosSignature: 'sig-photos',
            paymentFolder: 'moments/orders/MOM-TEST-01/payment',
            paymentSignature: 'sig-payment',
          }),
        };
      }

      if (String(url).startsWith('https://api.cloudinary.com/v1_1/demo-cloud/')) {
        const folder = options.body.get('folder');
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            secure_url: `https://res.cloudinary.com/demo-cloud/image/upload/${folder}/img.png`,
            public_id: `${folder}/img`,
            bytes: 1234,
          }),
        };
      }

      if (url === '/api/orders') {
        const body = JSON.parse(options.body);
        expect(body.orderNumber).toBe('MOM-TEST-01');
        expect(body.photos).toHaveLength(2);
        expect(body.photos[0].url).toContain('res.cloudinary.com/demo-cloud');
        expect(body.photos[1].url).toContain('res.cloudinary.com/demo-cloud');
        expect(body.paymentScreenshot.url).toContain(
          'moments/orders/MOM-TEST-01/payment'
        );
        return {
          ok: true,
          status: 201,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({
            persisted: true,
            orderNumber: 'MOM-TEST-01',
            storageProvider: 'cloudinary',
            paymentStatus: 'pending_verification',
          }),
        };
      }

      throw new Error(`Unexpected fetch URL: ${url}`);
    });
    globalThis.fetch = fetchMock;

    render(<App />);
    fireEvent.click(
      screen.getByRole('button', { name: /Let's make your album/i })
    );

    const nameInput = await screen.findByPlaceholderText(
      'Your name',
      {},
      { timeout: 3000 }
    );
    fireEvent.change(nameInput, { target: { value: 'Diya Rao' } });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    const phoneInput = await screen.findByPlaceholderText(
      '+91 98765 43210',
      {},
      { timeout: 3000 }
    );
    fireEvent.change(phoneInput, { target: { value: '9876543210' } });
    fireEvent.click(screen.getByRole('button', { name: /That's me/i }));

    await screen.findByText(/Choose the moments/i, {}, { timeout: 3000 });
    fireEvent.change(document.getElementById('photos'), {
      target: {
        files: [
          new File(['img1'], 'trip.jpg', { type: 'image/jpeg' }),
          new File(['img2'], 'coast.png', { type: 'image/png' }),
        ],
      },
    });
    expect(screen.getByText('2 photos selected')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Looks good/i }));

    await screen.findByText(/kind of keepsake/i, {}, { timeout: 3000 });
    fireEvent.click(screen.getByRole('button', { name: /Make it signature/i }));

    const addrInput = await screen.findByPlaceholderText(
      'House, street and area',
      {},
      { timeout: 3000 }
    );
    fireEvent.change(addrInput, { target: { value: '12 MG Road' } });
    fireEvent.change(screen.getByPlaceholderText('City'), {
      target: { value: 'Pune' },
    });
    fireEvent.change(screen.getByPlaceholderText('State'), {
      target: { value: 'Maharashtra' },
    });
    fireEvent.change(screen.getByPlaceholderText('PIN code'), {
      target: { value: '411001' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Continue to payment/i })
    );

    await screen.findByText(/Make it official/i, {}, { timeout: 3000 });
    fireEvent.change(document.getElementById('proof'), {
      target: {
        files: [new File(['pay'], 'upi.png', { type: 'image/png' })],
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Place my order/i }));

    await screen.findByText(/Thank you, Diya Rao\./i, {}, { timeout: 3000 });
    expect(
      screen.getByText(/Order MOM-TEST-01 received · Storage: cloudinary/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to moments/i }));
    await screen.findByText('A little beginning', {}, { timeout: 3000 });
  }, 15000);
});
