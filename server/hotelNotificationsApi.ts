/**
 * Server-Side Automated Hotel Booking Confirmations & Receipt Notifications
 * Supports:
 * - WhatsApp Business Cloud API (Meta)
 * - SMS via Termii API
 * - Email via Resend API
 * Never fabricates success — honestly reports 'sent', 'not_configured', or 'failed'.
 */
import express from 'express';

function escapeHtml(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizePhoneDigits(raw: string): string {
  return (raw || '').replace(/[^\d]/g, '').slice(0, 16);
}

function isValidEmail(email: string): boolean {
  return typeof email === 'string' && email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

export interface ChannelDispatchResult {
  channel: 'whatsapp' | 'sms' | 'email';
  deliveryStatus: 'sent' | 'not_configured' | 'failed';
  detail: string;
}

export function createHotelNotificationsRouter(): express.Router {
  const router = express.Router();

  /**
   * GET /api/hotel/notifications/status
   * Reports which live messaging channels have server credentials configured.
   */
  router.get('/status', (_req, res) => {
    const whatsappReady = Boolean(
      (process.env.WHATSAPP_ACCESS_TOKEN || '').trim() &&
      (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim()
    );
    const smsReady = Boolean((process.env.TERMII_API_KEY || '').trim());
    const emailReady = Boolean(
      (process.env.RESEND_API_KEY || '').trim() && (process.env.EMAIL_FROM || '').trim()
    );

    res.json({
      success: true,
      channels: {
        whatsapp: { configured: whatsappReady },
        sms: { configured: smsReady },
        email: { configured: emailReady },
      },
    });
  });

  /**
   * POST /api/hotel/notifications/send-receipt
   * Dispatches automated booking confirmation & receipt across requested live channels.
   */
  router.post('/send-receipt', async (req, res) => {
    const guestName = String(req.body?.guestName || 'Guest').trim().slice(0, 100);
    const guestEmail = String(req.body?.guestEmail || '').trim().toLowerCase();
    const guestPhone = normalizePhoneDigits(String(req.body?.guestPhone || ''));
    const hotelName = String(req.body?.hotelName || 'M2 Hotel').trim().slice(0, 100);
    const roomLabel = String(req.body?.roomLabel || 'Room').trim().slice(0, 80);
    const checkInDate = String(req.body?.checkInDate || '').trim().slice(0, 20);
    const checkOutDate = String(req.body?.checkOutDate || '').trim().slice(0, 20);
    const amount = Number(req.body?.amount || 0);
    const currency = String(req.body?.currency || 'NGN').toUpperCase().slice(0, 6);
    const reference = String(req.body?.reference || '').trim().slice(0, 120);
    const bookingId = String(req.body?.bookingId || '').trim().slice(0, 120);
    const requestedChannels: string[] = Array.isArray(req.body?.channels)
      ? req.body.channels.map((c: unknown) => String(c).toLowerCase())
      : ['whatsapp', 'sms', 'email'];

    if (!bookingId) {
      return res.status(400).json({ success: false, error: 'Booking ID is required.' });
    }

    const receiptText = [
      `Booking Confirmed — ${hotelName}`,
      `Guest: ${guestName}`,
      `Room: ${roomLabel}`,
      `Check-in: ${checkInDate} | Check-out: ${checkOutDate}`,
      `Amount: ${currency} ${amount.toLocaleString()}`,
      reference ? `Ref: ${reference}` : `Booking ID: ${bookingId}`,
    ].join('\n');

    const results: ChannelDispatchResult[] = [];

    // 1. WhatsApp Business Cloud API (Meta)
    if (requestedChannels.includes('whatsapp')) {
      const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
      const phoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
      if (!token || !phoneId) {
        results.push({
          channel: 'whatsapp',
          deliveryStatus: 'not_configured',
          detail: 'Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Secrets.',
        });
      } else if (!guestPhone || guestPhone.length < 8) {
        results.push({
          channel: 'whatsapp',
          deliveryStatus: 'failed',
          detail: 'Valid guest phone number (with country code) required for WhatsApp.',
        });
      } else {
        try {
          const waRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                messaging_product: 'whatsapp',
                to: guestPhone,
                type: 'text',
                text: { body: receiptText },
              }),
            }
          );
          results.push({
            channel: 'whatsapp',
            deliveryStatus: waRes.ok ? 'sent' : 'failed',
            detail: waRes.ok ? 'WhatsApp receipt delivered.' : `WhatsApp API HTTP ${waRes.status}`,
          });
        } catch {
          results.push({ channel: 'whatsapp', deliveryStatus: 'failed', detail: 'WhatsApp network error.' });
        }
      }
    }

    // 2. SMS via Termii
    if (requestedChannels.includes('sms')) {
      const apiKey = (process.env.TERMII_API_KEY || '').trim();
      const senderId = (process.env.TERMII_SENDER_ID || 'M2Hotel').trim().slice(0, 11);
      if (!apiKey) {
        results.push({
          channel: 'sms',
          deliveryStatus: 'not_configured',
          detail: 'Set TERMII_API_KEY in Secrets to enable live SMS.',
        });
      } else if (!guestPhone || guestPhone.length < 8) {
        results.push({
          channel: 'sms',
          deliveryStatus: 'failed',
          detail: 'Valid guest phone number required for SMS.',
        });
      } else {
        try {
          const smsRes = await fetch('https://v3.api.termii.com/api/sms/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: guestPhone,
              from: senderId,
              sms: receiptText,
              type: 'plain',
              channel: 'generic',
              api_key: apiKey,
            }),
          });
          results.push({
            channel: 'sms',
            deliveryStatus: smsRes.ok ? 'sent' : 'failed',
            detail: smsRes.ok ? 'SMS receipt dispatched.' : `SMS API HTTP ${smsRes.status}`,
          });
        } catch {
          results.push({ channel: 'sms', deliveryStatus: 'failed', detail: 'SMS network error.' });
        }
      }
    }

    // 3. Email via Resend
    if (requestedChannels.includes('email')) {
      const resendKey = (process.env.RESEND_API_KEY || '').trim();
      const fromEmail = (process.env.EMAIL_FROM || '').trim();
      if (!resendKey || !fromEmail) {
        results.push({
          channel: 'email',
          deliveryStatus: 'not_configured',
          detail: 'Set RESEND_API_KEY and EMAIL_FROM in Secrets to enable live email.',
        });
      } else if (!isValidEmail(guestEmail)) {
        results.push({
          channel: 'email',
          deliveryStatus: 'failed',
          detail: 'Valid guest email required for receipt email.',
        });
      } else {
        try {
          const safeHtml = `
            <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="margin:0 0 8px;color:#0f172a;">Booking Confirmed — ${escapeHtml(hotelName)}</h2>
              <p style="margin:0 0 16px;color:#475569;">Hello ${escapeHtml(guestName)}, here is your official booking receipt.</p>
              <table style="width:100%;border-collapse:collapse;font-size:14px;">
                <tr><td style="padding:6px 0;color:#64748b;">Room</td><td style="text-align:right;font-weight:600;">${escapeHtml(roomLabel)}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Check-in</td><td style="text-align:right;">${escapeHtml(checkInDate)}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Check-out</td><td style="text-align:right;">${escapeHtml(checkOutDate)}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Amount</td><td style="text-align:right;font-weight:700;">${escapeHtml(currency)} ${amount.toLocaleString()}</td></tr>
                <tr><td style="padding:6px 0;color:#64748b;">Reference</td><td style="text-align:right;font-family:monospace;">${escapeHtml(reference || bookingId)}</td></tr>
              </table>
            </div>`;
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [guestEmail],
              subject: `Booking Receipt — ${hotelName} (${reference || bookingId})`,
              html: safeHtml,
            }),
          });
          results.push({
            channel: 'email',
            deliveryStatus: emailRes.ok ? 'sent' : 'failed',
            detail: emailRes.ok ? 'Email receipt sent.' : `Email API HTTP ${emailRes.status}`,
          });
        } catch {
          results.push({ channel: 'email', deliveryStatus: 'failed', detail: 'Email network error.' });
        }
      }
    }

    return res.json({
      success: true,
      bookingId,
      results,
    });
  });

  return router;
}
