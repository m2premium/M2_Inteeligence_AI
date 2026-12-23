/**
 * Server-Side Payment Gateway Proxy (Paystack & Flutterwave)
 * Keeps secret keys strictly in process.env — never exposed to browser clients.
 */
import express from 'express';
import crypto from 'node:crypto';

const ALLOWED_CURRENCIES = new Set(['NGN', 'USD', 'GBP', 'EUR']);
const SAFE_REF_PATTERN = /^[a-zA-Z0-9._-]{4,120}$/;

function isValidEmail(email: string): boolean {
  return typeof email === 'string' && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function getPaystackKey(): string {
  return (process.env.PAYSTACK_SECRET_KEY || '').trim();
}

function getFlutterwaveKey(): string {
  return (process.env.FLUTTERWAVE_SECRET_KEY || '').trim();
}

export function createHotelPaymentsRouter(): express.Router {
  const router = express.Router();

  /**
   * GET /api/hotel/payments/status
   * Returns provider readiness without leaking any secret key value.
   */
  router.get('/status', (_req, res) => {
    res.json({
      success: true,
      providers: {
        paystack: { configured: Boolean(getPaystackKey()) },
        flutterwave: { configured: Boolean(getFlutterwaveKey()) },
      },
    });
  });

  /**
   * POST /api/hotel/payments/initialize
   * Starts a real checkout transaction with Paystack or Flutterwave.
   */
  router.post('/initialize', async (req, res) => {
    const provider = String(req.body?.provider || '').toLowerCase();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const bookingId = String(req.body?.bookingId || '').trim();
    const currency = String(req.body?.currency || 'NGN').toUpperCase();
    const amount = Number(req.body?.amount);
    const guestName = String(req.body?.guestName || 'Guest').trim().slice(0, 100);
    const callbackUrlRaw = typeof req.body?.callbackUrl === 'string' ? req.body.callbackUrl.trim() : '';

    if (provider !== 'paystack' && provider !== 'flutterwave') {
      return res.status(400).json({ success: false, error: 'Choose paystack or flutterwave.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'A valid guest email is required.' });
    }
    if (!bookingId || !SAFE_REF_PATTERN.test(bookingId)) {
      return res.status(400).json({ success: false, error: 'A valid booking ID is required.' });
    }
    if (!ALLOWED_CURRENCIES.has(currency)) {
      return res.status(400).json({ success: false, error: 'Unsupported currency.' });
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
      return res.status(400).json({ success: false, error: 'Payment amount must be greater than zero.' });
    }

    let safeCallback = `${(process.env.APP_URL || '').replace(/\/$/, '')}/`;
    if (callbackUrlRaw) {
      try {
        const parsed = new URL(callbackUrlRaw);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          safeCallback = parsed.toString();
        }
      } catch {
        // Keep server fallback callback URL
      }
    }

    const reference = `M2HTL-${bookingId.slice(0, 20)}-${crypto.randomBytes(4).toString('hex')}`;

    try {
      if (provider === 'paystack') {
        const secretKey = getPaystackKey();
        if (!secretKey) {
          return res.status(503).json({
            success: false,
            code: 'PAYSTACK_NOT_CONFIGURED',
            error: 'PAYSTACK_SECRET_KEY is not configured in server Secrets yet.',
          });
        }
        const response = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            amount: Math.round(amount * 100), // Paystack expects kobo / minor units
            currency,
            reference,
            callback_url: safeCallback,
            metadata: { bookingId, guestName, platform: 'M2 Hotel Online' },
          }),
        });
        const data = (await response.json()) as {
          status?: boolean;
          message?: string;
          data?: { authorization_url?: string; reference?: string };
        };
        if (!response.ok || !data.status || !data.data?.authorization_url) {
          return res.status(502).json({
            success: false,
            error: data.message || 'Paystack rejected payment initialization.',
          });
        }
        return res.json({
          success: true,
          provider: 'paystack',
          reference: data.data.reference || reference,
          authorizationUrl: data.data.authorization_url,
        });
      }

      // Flutterwave
      const flwKey = getFlutterwaveKey();
      if (!flwKey) {
        return res.status(503).json({
          success: false,
          code: 'FLUTTERWAVE_NOT_CONFIGURED',
          error: 'FLUTTERWAVE_SECRET_KEY is not configured in server Secrets yet.',
        });
      }
      const response = await fetch('https://api.flutterwave.com/v3/payments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${flwKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tx_ref: reference,
          amount,
          currency,
          redirect_url: safeCallback,
          customer: { email, name: guestName },
          meta: { bookingId, platform: 'M2 Hotel Online' },
          customizations: { title: 'M2 Hotel Booking Payment' },
        }),
      });
      const data = (await response.json()) as {
        status?: string;
        message?: string;
        data?: { link?: string };
      };
      if (!response.ok || data.status !== 'success' || !data.data?.link) {
        return res.status(502).json({
          success: false,
          error: data.message || 'Flutterwave rejected payment initialization.',
        });
      }
      return res.json({
        success: true,
        provider: 'flutterwave',
        reference,
        authorizationUrl: data.data.link,
      });
    } catch {
      return res.status(502).json({
        success: false,
        error: 'Unable to reach the payment provider right now.',
      });
    }
  });

  /**
   * POST /api/hotel/payments/verify
   * Verifies a transaction directly with Paystack or Flutterwave using server credentials.
   */
  router.post('/verify', async (req, res) => {
    const provider = String(req.body?.provider || '').toLowerCase();
    const reference = String(req.body?.reference || '').trim();

    if (provider !== 'paystack' && provider !== 'flutterwave') {
      return res.status(400).json({ success: false, error: 'Choose paystack or flutterwave.' });
    }
    if (!SAFE_REF_PATTERN.test(reference)) {
      return res.status(400).json({ success: false, error: 'Invalid payment reference.' });
    }

    try {
      if (provider === 'paystack') {
        const secretKey = getPaystackKey();
        if (!secretKey) {
          return res.status(503).json({ success: false, error: 'PAYSTACK_SECRET_KEY is not configured.' });
        }
        const response = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${secretKey}` } }
        );
        const data = (await response.json()) as {
          status?: boolean;
          data?: { status?: string; amount?: number; currency?: string; reference?: string };
        };
        const verified = response.ok && data.status === true && data.data?.status === 'success';
        return res.json({
          success: true,
          provider: 'paystack',
          verified,
          reference: data.data?.reference || reference,
          amount: typeof data.data?.amount === 'number' ? data.data.amount / 100 : null,
          currency: data.data?.currency || null,
          gatewayStatus: data.data?.status || 'unknown',
        });
      }

      const flwKey = getFlutterwaveKey();
      if (!flwKey) {
        return res.status(503).json({ success: false, error: 'FLUTTERWAVE_SECRET_KEY is not configured.' });
      }
      const response = await fetch(
        `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${flwKey}` } }
      );
      const data = (await response.json()) as {
        status?: string;
        data?: { status?: string; amount?: number; currency?: string; tx_ref?: string };
      };
      const verified = response.ok && data.status === 'success' && data.data?.status === 'successful';
      return res.json({
        success: true,
        provider: 'flutterwave',
        verified,
        reference: data.data?.tx_ref || reference,
        amount: typeof data.data?.amount === 'number' ? data.data.amount : null,
        currency: data.data?.currency || null,
        gatewayStatus: data.data?.status || 'unknown',
      });
    } catch {
      return res.status(502).json({ success: false, error: 'Unable to verify payment right now.' });
    }
  });

  return router;
}

/**
 * Webhook signature verification helpers (timing-safe).
 */
export function verifyPaystackSignature(rawBody: string, signatureHeader: string): boolean {
  const secret = (process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY || '').trim();
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf-8');
  const b = Buffer.from(signatureHeader.trim(), 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyFlutterwaveHash(verifHashHeader: string): boolean {
  const expected = (process.env.FLUTTERWAVE_WEBHOOK_HASH || '').trim();
  if (!expected || !verifHashHeader) return false;
  const a = Buffer.from(expected, 'utf-8');
  const b = Buffer.from(verifHashHeader.trim(), 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
