/**
 * M2 Hotel Online Hub — Real-Time Cross-Device Sync, Payments & Receipts
 * - Firebase Auth (Google Sign-In via signInWithPopup)
 * - Firestore Enterprise live onSnapshot sync (bookings & rooms, strictly bounded)
 * - Server-side Paystack & Flutterwave checkout + verify
 * - Server-side WhatsApp, SMS (Termii) & Email (Resend) receipt delivery
 */
import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Cloud,
  CreditCard,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
} from '../lib/firebase.js';
import { AuthClient } from '../core/auth/AuthClient.js';
import { useHistoryOverlay } from '../core/navigation/useBackNavigation.js';

interface HotelBookingRecord {
  id: string;
  hotelId: string;
  roomId: string;
  roomLabel: string;
  guestId: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  checkInDate: string;
  checkOutDate: string;
  amount: number;
  currency: 'NGN' | 'USD' | 'GBP' | 'EUR';
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  paymentStatus: 'unpaid' | 'pending' | 'verified';
  paymentReference?: string;
  notificationSent: boolean;
}

interface ProviderReadiness {
  paystack: boolean;
  flutterwave: boolean;
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
}

const DEFAULT_HOTEL_ID = 'm2-flagship-hotel';

interface HotelOnlineHubProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HotelOnlineHub: React.FC<HotelOnlineHubProps> = ({ isOpen, onClose }) => {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [bookings, setBookings] = useState<HotelBookingRecord[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [readiness, setReadiness] = useState<ProviderReadiness>({
    paystack: false,
    flutterwave: false,
    whatsapp: false,
    sms: false,
    email: false,
  });

  // New Booking Form (bounded to blueprint maxLength rules)
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [roomLabel, setRoomLabel] = useState('Executive Suite 101');
  const [checkInDate, setCheckInDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkOutDate, setCheckOutDate] = useState(() => {
    const d = new Date(Date.now() + 86_400_000);
    return d.toISOString().slice(0, 10);
  });
  const [amount, setAmount] = useState('45000');
  const [currency, setCurrency] = useState<'NGN' | 'USD' | 'GBP' | 'EUR'>('NGN');

  useHistoryOverlay({
    id: 'modal:hotel_online_hub',
    isOpen,
    tier: 'modal',
    label: 'M2 Hotel Online Hub',
    onClose,
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user?.displayName && !guestName) {
        setGuestName(user.displayName.slice(0, 100));
      }
    });
    return unsub;
  }, []);

  // Probe server payment & messaging readiness whenever opened
  useEffect(() => {
    if (!isOpen) return;
    const headers = AuthClient.getInstance().getAuthHeaders();
    Promise.all([
      fetch('/api/hotel/payments/status', { headers }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/hotel/notifications/status', { headers }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([pay, notif]) => {
        setReadiness({
          paystack: Boolean(pay?.providers?.paystack?.configured),
          flutterwave: Boolean(pay?.providers?.flutterwave?.configured),
          whatsapp: Boolean(notif?.channels?.whatsapp?.configured),
          sms: Boolean(notif?.channels?.sms?.configured),
          email: Boolean(notif?.channels?.email?.configured),
        });
      })
      .catch(() => {});
  }, [isOpen]);

  // Real-time Firestore listener (strictly gated on authReady + fbUser + guestId scope + limit)
  const uid = fbUser?.uid;
  useEffect(() => {
    if (!isOpen || !authReady || !uid) {
      setBookings([]);
      return;
    }
    const bookingsPath = `hotels/${DEFAULT_HOTEL_ID}/bookings`;
    const q = query(
      collection(db, bookingsPath),
      where('guestId', '==', uid),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: HotelBookingRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HotelBookingRecord, 'id'>),
        }));
        setBookings(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, bookingsPath);
        } catch (e) {
          setErrorMessage(e instanceof Error ? e.message : 'Unable to sync bookings.');
        }
      }
    );
    return unsub;
  }, [isOpen, authReady, uid]);

  if (!isOpen) return null;

  const ensureUserProfileAndHotel = async (user: User) => {
    const userPath = `users/${user.uid}`;
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        {
          uid: user.uid,
          displayName: (user.displayName || 'M2 Guest').slice(0, 80),
          email: (user.email || 'guest@example.com').slice(0, 254),
          role: 'guest',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } catch {
      // Profile may already exist — safe to continue
      void userPath;
    }

    const hotelPath = `hotels/${DEFAULT_HOTEL_ID}`;
    try {
      await setDoc(doc(db, 'hotels', DEFAULT_HOTEL_ID), {
        ownerId: user.uid,
        name: 'M2 Flagship Hotel',
        location: 'Talata Mafara, Zamfara State',
        currency: 'NGN',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Hotel may already exist and be owned by another user — safe to continue
      void hotelPath;
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsBusy(true);
    try {
      const cred = await signInWithGooglePopup();
      await ensureUserProfileAndHotel(cred.user);
      setStatusMessage(`Signed in as ${cred.user.email || cred.user.displayName}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbUser) return;
    setErrorMessage(null);
    setStatusMessage(null);

    const cleanName = guestName.trim().slice(0, 100);
    const cleanEmail = (fbUser.email || '').trim().toLowerCase();
    const numericAmount = Number(amount);
    if (cleanName.length < 2) {
      setErrorMessage('Enter guest full name (at least 2 characters).');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Signed-in Google account must include a verified email.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Enter a valid booking amount greater than zero.');
      return;
    }

    setIsBusy(true);
    const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `hotels/${DEFAULT_HOTEL_ID}/bookings/${bookingId}`;

    try {
      await setDoc(doc(db, 'hotels', DEFAULT_HOTEL_ID, 'bookings', bookingId), {
        hotelId: DEFAULT_HOTEL_ID,
        roomId: 'room_101',
        roomLabel: roomLabel.trim().slice(0, 80) || 'Room 101',
        guestId: fbUser.uid,
        guestName: cleanName,
        guestEmail: cleanEmail,
        ...(guestPhone.trim() ? { guestPhone: guestPhone.trim().slice(0, 24) } : {}),
        checkInDate,
        checkOutDate,
        amount: numericAmount,
        currency,
        status: 'pending',
        paymentStatus: 'unpaid',
        notificationSent: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMessage('Booking synced live to Firestore across all devices.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setErrorMessage('Could not create booking. Ensure hotel exists and you are verified.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleInitializePayment = async (
    booking: HotelBookingRecord,
    provider: 'paystack' | 'flutterwave'
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBusy(true);
    try {
      const res = await fetch('/api/hotel/payments/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...AuthClient.getInstance().getAuthHeaders(),
        },
        body: JSON.stringify({
          provider,
          bookingId: booking.id,
          email: booking.guestEmail,
          guestName: booking.guestName,
          amount: booking.amount,
          currency: booking.currency,
          callbackUrl: window.location.origin,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || `${provider} initialization failed.`);
        return;
      }
      if (data.reference && fbUser) {
        await updateDoc(doc(db, 'hotels', DEFAULT_HOTEL_ID, 'bookings', booking.id), {
          paymentReference: String(data.reference).slice(0, 120),
          paymentStatus: 'pending',
          updatedAt: serverTimestamp(),
        });
      }
      setStatusMessage(
        `${provider.toUpperCase()} checkout ready (Ref: ${data.reference}). Open checkout URL: ${data.authorizationUrl}`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Payment gateway error.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSendReceipts = async (booking: HotelBookingRecord) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBusy(true);
    try {
      const res = await fetch('/api/hotel/notifications/send-receipt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...AuthClient.getInstance().getAuthHeaders(),
        },
        body: JSON.stringify({
          bookingId: booking.id,
          hotelName: 'M2 Flagship Hotel',
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone || '',
          roomLabel: booking.roomLabel,
          checkInDate: booking.checkInDate,
          checkOutDate: booking.checkOutDate,
          amount: booking.amount,
          currency: booking.currency,
          reference: booking.paymentReference || booking.id,
          channels: ['whatsapp', 'sms', 'email'],
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Failed to trigger notifications.');
        return;
      }
      const summaryLines = (data.results || [])
        .map((r: { channel: string; deliveryStatus: string }) => `${r.channel}: ${r.deliveryStatus}`)
        .join(' · ');
      setStatusMessage(`Receipt dispatch report — ${summaryLines}`);

      if (fbUser && Array.isArray(data.results)) {
        for (const r of data.results as Array<{ channel: string; deliveryStatus: string; detail: string }>) {
          const logId = `notif_${Date.now().toString(36)}_${r.channel}`;
          try {
            await setDoc(doc(db, 'hotels', DEFAULT_HOTEL_ID, 'notifications', logId), {
              hotelId: DEFAULT_HOTEL_ID,
              bookingId: booking.id,
              guestId: fbUser.uid,
              channel: r.channel,
              deliveryStatus: r.deliveryStatus,
              summary: String(r.detail || '').slice(0, 240),
              createdAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking audit log write
          }
        }
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Notification dispatch error.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      id="hotel-online-hub-modal"
      role="dialog"
      aria-label="M2 Hotel Online Cloud Hub"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-[#f4f7fb] dark:bg-[#121822] text-stone-950 dark:text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#bfd0e6] dark:border-[#2a384d] bg-white/85 dark:bg-[#18202e] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate">M2 Hotel Online Hub</h3>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">
                Firebase live sync, Paystack / Flutterwave payments &amp; WhatsApp / SMS / Email receipts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hotel Online Hub"
            className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-[#243044] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto m2-scroll-clean p-5 space-y-4">
          {/* Live Cloud / Gateway / Messaging Readiness Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]">
            {[
              { label: 'Firestore Sync', ready: true, icon: Cloud },
              { label: 'Paystack', ready: readiness.paystack, icon: CreditCard },
              { label: 'Flutterwave', ready: readiness.flutterwave, icon: CreditCard },
              { label: 'WhatsApp', ready: readiness.whatsapp, icon: MessageCircle },
              { label: 'SMS (Termii)', ready: readiness.sms, icon: Smartphone },
              { label: 'Email (Resend)', ready: readiness.email, icon: Mail },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`px-2.5 py-2 rounded-xl border flex flex-col gap-1 ${
                    item.ready
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-1 font-semibold truncate">
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <span className="text-[10px] opacity-85">
                    {item.ready ? 'Connected' : 'Add Secret Key'}
                  </span>
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl border border-rose-400/50 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs break-words">
              {errorMessage}
            </div>
          )}
          {statusMessage && (
            <div className="p-3 rounded-xl border border-emerald-400/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs break-words flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Firebase Auth Gate */}
          {!fbUser ? (
            <div className="p-6 rounded-2xl border border-[#bfd0e6] dark:border-[#2a384d] bg-white dark:bg-[#18202e] text-center space-y-3">
              <Cloud className="w-8 h-8 text-sky-600 dark:text-sky-400 mx-auto" />
              <h4 className="text-sm font-bold">Connect Your Firebase Account for Live Sync</h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                Sign in with Google to synchronize rooms, bookings, payments, and receipt logs in real time across staff and guest devices.
              </p>
              <button
                type="button"
                id="btn-hotel-google-signin"
                onClick={handleGoogleSignIn}
                disabled={isBusy}
                className="px-4 py-2.5 rounded-xl bg-stone-950 dark:bg-white text-white dark:text-stone-950 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
              >
                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#18202e] border border-[#bfd0e6] dark:border-[#2a384d] text-xs">
                <span className="truncate font-medium">
                  Connected: <strong>{fbUser.email || fbUser.displayName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOutFirebase()}
                  className="text-stone-500 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer font-semibold shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>

              {/* Create Booking Form */}
              <form
                onSubmit={handleCreateBooking}
                className="p-4 rounded-xl bg-white dark:bg-[#18202e] border border-[#bfd0e6] dark:border-[#2a384d] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
              >
                <div className="sm:col-span-3 font-bold text-xs flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-emerald-600" />
                  <span>New Real-Time Synced Booking</span>
                </div>
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Guest Full Name"
                  maxLength={100}
                  required
                  className="px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                />
                <input
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="Phone (+234...)"
                  maxLength={24}
                  className="px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                />
                <input
                  value={roomLabel}
                  onChange={(e) => setRoomLabel(e.target.value)}
                  placeholder="Room (e.g. Suite 101)"
                  maxLength={80}
                  required
                  className="px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                />
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  required
                  className="px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                />
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  required
                  className="px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                />
                <div className="flex gap-1.5">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'NGN' | 'USD' | 'GBP' | 'EUR')}
                    className="px-2 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-white dark:bg-[#1a2333]"
                  >
                    <option value="NGN">NGN</option>
                    <option value="USD">USD</option>
                    <option value="GBP">GBP</option>
                    <option value="EUR">EUR</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount"
                    required
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#c4d3e6] dark:border-[#2f3d52] bg-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="sm:col-span-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isBusy ? 'Saving to Cloud…' : 'Create Live Booking'}
                </button>
              </form>

              {/* Live Bookings List */}
              <div className="space-y-2">
                <div className="text-xs font-bold">Live Synced Bookings ({bookings.length})</div>
                {bookings.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-[#bfd0e6] dark:border-[#2a384d] text-center text-xs text-stone-500">
                    No bookings synced yet. Create one above to test real-time cross-device sync.
                  </div>
                ) : (
                  bookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="p-3.5 rounded-xl bg-white dark:bg-[#18202e] border border-[#bfd0e6] dark:border-[#2a384d] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold">
                          {bk.guestName} · <span className="font-mono">{bk.roomLabel}</span>
                        </div>
                        <div className="text-[11px] text-stone-600 dark:text-stone-400">
                          {bk.checkInDate} → {bk.checkOutDate} · {bk.currency} {bk.amount.toLocaleString()} · Status: <strong>{bk.status}</strong> · Payment: <strong>{bk.paymentStatus}</strong>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleInitializePayment(bk, 'paystack')}
                          disabled={isBusy}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer"
                        >
                          Paystack
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleInitializePayment(bk, 'flutterwave')}
                          disabled={isBusy}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                        >
                          Flutterwave
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSendReceipts(bk)}
                          disabled={isBusy}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send Receipt</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
