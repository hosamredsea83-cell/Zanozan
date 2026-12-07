import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Users,
  X
} from 'lucide-react';
import type { SubscriberSiteSettings } from '../../types/theme';
import type { BookingRequest } from '../trips/BookingQueueModal';
import type { TripBooking } from '../bookings/BookingsManagerView';
import { formatDateDDMMYYYY } from '../../utils/activityDisplayHelpers';

export interface AiRecommendedExperience {
  catalogId: string;
  kind: 'activity' | 'trip';
  title: string;
  city: string;
  durationLabel: string;
  imageUrl: string;
  currency: 'EGP' | 'EUR';
  rawUnitPrice: number;
  finalUnitPrice: number;
  discountPercentApprox: number;
  supportsPrivateGroup: boolean;
  privateFinalPrice: number;
  nearestDate: string;
  remainingSeats: number;
  ratingAvg: number;
  providerName: string;
}

export interface AiPreparedBookingPayload {
  catalogId: string;
  canonicalActivityId: string;
  resaleSubscriberId?: string;
  entityKind: 'activity' | 'trip';
  title: string;
  city: string;
  imageUrl: string;
  tripDate: string;
  slotLabel: string;
  bookingMode: 'per_person' | 'private_group';
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  requiresPickup: boolean;
  pickupLocation: string;
  paymentMethod: 'cash_on_pickup' | 'deposit' | 'online_card';
  customerName: string;
  customerPhone: string;
  promoCode?: string;
  promoTitle?: string;
  remainingSeats: number;
  availabilityOk: boolean;
  availabilityError?: string | null;
  missingCustomerFields: string[];
  handoffMode: 'card_checkout_form' | 'ai_confirm_button' | 'collect_details';
  pricingBreakdown: {
    currency: 'EGP' | 'EUR';
    rawBase: number;
    discountedBase: number;
    discountSaved: number;
    promoSaved: number;
    fee: number;
    tax: number;
    total: number;
    depositAmount: number;
    remainingAmount: number;
  };
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedExperiences?: AiRecommendedExperience[];
  preparedBooking?: AiPreparedBookingPayload | null;
  confirmedBookingCode?: string;
  errorText?: string;
}

interface StorefrontAiConciergeProps {
  lang: string;
  isRtl: boolean;
  customerScope: 'platform' | 'company';
  registeredCompanyId?: string;
  registeredCompanyName?: string;
  previewOwnerId?: string;
  customerType: 'egyptian' | 'foreigner';
  customerNationality?: string;
  customerName?: string;
  customerPhone?: string;
  focusedActivityId?: string;
  siteSettings?: SubscriberSiteSettings;
  onOpenExperience: (catalogId: string) => void;
  onHandoffToCardCheckout: (prepared: AiPreparedBookingPayload) => void;
  onAiBookingConfirmed: (result: {
    entityKind: 'activity' | 'trip';
    booking?: BookingRequest;
    tripBooking?: TripBooking;
    prepared: AiPreparedBookingPayload;
  }) => void;
}

export const StorefrontAiConcierge: React.FC<StorefrontAiConciergeProps> = ({
  lang,
  isRtl,
  customerScope,
  registeredCompanyId,
  registeredCompanyName,
  previewOwnerId,
  customerType,
  customerNationality,
  customerName,
  customerPhone,
  focusedActivityId,
  siteSettings,
  onOpenExperience,
  onHandoffToCardCheckout,
  onAiBookingConfirmed
}) => {
  const aiConfig = siteSettings?.aiAssistant;
  const aiMode = aiConfig?.mode || 'advisory_and_booking';

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmingMsgId, setConfirmingMsgId] = useState<string | null>(null);
  const [draftCustomerName, setDraftCustomerName] = useState(customerName || '');
  const [draftCustomerPhone, setDraftCustomerPhone] = useState(customerPhone || '');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (customerName) setDraftCustomerName(customerName);
  }, [customerName]);

  useEffect(() => {
    if (customerPhone) setDraftCustomerPhone(customerPhone);
  }, [customerPhone]);

  const uiText = useMemo(() => {
    const isAr = lang === 'ar';
    const isDe = lang === 'de';
    const isRu = lang === 'ru';
    const assistantTitle =
      aiConfig?.assistantName?.trim() ||
      (isAr
        ? 'مساعد الحجز الذكي'
        : isDe
          ? 'KI-Reiseberater'
          : isRu
            ? 'Умный помощник'
            : 'AI Booking Concierge');
    const customWelcome = aiConfig?.welcomeMessage?.trim();
    const defaultWelcome = isAr
      ? aiMode === 'advisory_and_booking'
        ? `أهلاً بك في ${siteSettings?.siteName || 'منصتنا'}! أستطيع ترشيح أفضل العروض والرحلات المناسبة لميزانيتك، وإتمام تجهيز الحجز لك فوراً.`
        : `أهلاً بك في ${siteSettings?.siteName || 'منصتنا'}! أستطيع ترشيح أفضل الأنشطة والعروض المتاحة والإجابة عن استفساراتك.`
      : isDe
        ? `Willkommen bei ${siteSettings?.siteName || 'unserer Plattform'}! Fragen Sie nach Angeboten, Preisen oder freien Plätzen.`
        : isRu
          ? `Добро пожаловать в ${siteSettings?.siteName || 'нашу платформу'}! Подскажу лучшие туры, скидки и помогу с бронью.`
          : `Welcome to ${siteSettings?.siteName || 'our storefront'}! Ask me for the best deals, lowest prices, availability, or help booking.`;

    return {
      assistantTitle,
      welcome: customWelcome || defaultWelcome,
      modeBadge:
        aiMode === 'advisory_and_booking'
          ? isAr
            ? 'عروض + حجز ذكي'
            : isDe
              ? 'Beratung & Buchung'
              : isRu
                ? 'Подбор и бронь'
                : 'Deals + Smart Booking'
          : isAr
            ? 'مستشار عروض فقط'
            : isDe
              ? 'Nur Beratung'
              : isRu
                ? 'Только подбор'
                : 'Advisory Only',
      placeholder: isAr
        ? 'اسأل عن عرض، أقل سعر، أو اطلب حجز رحلة...'
        : isDe
          ? 'Nach Angeboten oder Buchung fragen...'
          : isRu
            ? 'Спросите о скидках или бронировании...'
            : 'Ask about offers, cheapest trips, or book...',
      sendLabel: isAr ? 'إرسال' : 'Send',
      viewDetails: isAr ? 'عرض التفاصيل' : isDe ? 'Details' : isRu ? 'Подробнее' : 'View Details',
      confirmBookingBtn: isAr
        ? 'تأكيد وإصدار الحجز الآن'
        : isDe
          ? 'Buchung jetzt bestätigen'
          : isRu
            ? 'Подтвердить бронирование'
            : 'Confirm & Issue Booking',
      cardCheckoutBtn: isAr
        ? 'المتابعة لإدخال البطاقة في صفحة الدفع الآمنة'
        : isDe
          ? 'Weiter zur sicheren Kartenzahlung'
          : isRu
            ? 'Перейти к безопасной оплате картой'
            : 'Continue to Secure Card Checkout',
      cardSafetyNotice: isAr
        ? 'لحماية بياناتك المالية: لا تُدخل رقم البطاقة في المحادثة. سيتم نقلك لنموذج الدفع الآمن بكامل تفاصيل الحجز.'
        : 'For your security, card details are entered only on the protected checkout form.',
      starters: isAr
        ? [
            'ما هي أفضل العروض والخصومات المتاحة اليوم؟',
            'أرخص أنشطة متاحة حالياً',
            ...(aiMode === 'advisory_and_booking' ? ['أريد حجز رحلة لفردين غداً'] : ['ما المتاح في الغردقة؟'])
          ]
        : [
            'What are the best offers available today?',
            'Show me the lowest priced activities',
            ...(aiMode === 'advisory_and_booking'
              ? ['Help me book a trip for 2 adults']
              : ['Best activities for families'])
          ]
    };
  }, [lang, aiConfig, aiMode, siteSettings?.siteName]);

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: uiText.welcome
    }
  ]);

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${siteSettings?.ownerId || 'default'}-${aiMode}-${lang}`,
        role: 'assistant',
        text: uiText.welcome
      }
    ]);
  }, [siteSettings?.ownerId, aiMode, lang, uiText.welcome]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (aiMode === 'off') {
    return null;
  }

  const formatMoney = (amount: number, cur: 'EGP' | 'EUR') =>
    cur === 'EGP'
      ? `${amount.toLocaleString()} ${lang === 'ar' ? 'ج.م' : 'EGP'}`
      : `€${amount.toLocaleString()}`;

  const sendMessage = async (textOverride?: string) => {
    const cleanText = (textOverride ?? inputText).trim();
    if (!cleanText || sending) return;

    const userMsg: ChatMessageItem = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: cleanText
    };
    const nextHistory = messages
      .filter((m) => m.id !== 'welcome-msg' && !m.id.startsWith('welcome-'))
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInputText('');
    setSending(true);

    try {
      const res = await fetch('/api/public/ai-concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleanText,
          history: nextHistory,
          lang,
          customerScope,
          registeredCompanyId,
          registeredCompanyName,
          previewOwnerId,
          customerType,
          customerNationality,
          customerName: draftCustomerName || customerName,
          customerPhone: draftCustomerPhone || customerPhone,
          focusedActivityId
        })
      });

      const data = (await res.json().catch(() => null)) as {
        replyText?: string;
        recommendedExperiences?: AiRecommendedExperience[];
        openCatalogId?: string;
        preparedBooking?: AiPreparedBookingPayload | null;
        error?: string;
      } | null;

      if (!res.ok || !data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text:
              data?.error ||
              (lang === 'ar'
                ? 'تعذر الاتصال بالمساعد الذكي حالياً.'
                : 'Unable to reach the AI assistant right now.'),
            errorText: data?.error
          }
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: data.replyText || '',
          recommendedExperiences: Array.isArray(data.recommendedExperiences)
            ? data.recommendedExperiences
            : [],
          preparedBooking: data.preparedBooking || null
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            lang === 'ar'
              ? 'حدث خطأ في الاتصال بالخادم، يرجى المحاولة مرة أخرى.'
              : 'Network error while contacting the AI assistant.'
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmNonCardBooking = async (msgId: string, prep: AiPreparedBookingPayload) => {
    const finalName = (draftCustomerName || prep.customerName || '').trim();
    const finalPhone = (draftCustomerPhone || prep.customerPhone || '').trim();
    if (!finalName || !finalPhone) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                errorText:
                  lang === 'ar'
                    ? 'يرجى إدخال الاسم ورقم الهاتف قبل تأكيد الحجز.'
                    : 'Please enter your name and phone number before confirming.'
              }
            : m
        )
      );
      return;
    }

    setConfirmingMsgId(msgId);
    try {
      const res = await fetch('/api/public/ai-concierge/confirm-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogId: prep.catalogId,
          tripDate: prep.tripDate,
          slotLabel: prep.slotLabel,
          bookingMode: prep.bookingMode,
          adultsCount: prep.adultsCount,
          childrenCount: prep.childrenCount,
          infantsCount: prep.infantsCount,
          paymentMethod: prep.paymentMethod === 'deposit' ? 'deposit' : 'cash_on_pickup',
          requiresPickup: prep.requiresPickup,
          pickupLocation: prep.pickupLocation,
          promoCode: prep.promoCode,
          customerName: finalName,
          customerPhone: finalPhone,
          customerType,
          customerNationality,
          customerScope,
          registeredCompanyId,
          registeredCompanyName,
          previewOwnerId
        })
      });

      const json = (await res.json().catch(() => null)) as {
        entityKind?: 'activity' | 'trip';
        booking?: BookingRequest;
        tripBooking?: TripBooking;
        error?: string;
      } | null;

      if (!res.ok || !json) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? {
                  ...m,
                  errorText:
                    json?.error ||
                    (lang === 'ar' ? 'تعذر تأكيد الحجز.' : 'Could not confirm booking.')
                }
              : m
          )
        );
        return;
      }

      const code =
        json.entityKind === 'trip'
          ? json.tripBooking?.bookingCode || json.booking?.bookingCode || ''
          : json.booking?.bookingCode || '';

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                errorText: undefined,
                confirmedBookingCode: code
              }
            : m
        )
      );

      onAiBookingConfirmed({
        entityKind: json.entityKind || prep.entityKind,
        booking: json.booking,
        tripBooking: json.tripBooking,
        prepared: {
          ...prep,
          customerName: finalName,
          customerPhone: finalPhone
        }
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? {
                ...m,
                errorText:
                  lang === 'ar'
                    ? 'تعذر الاتصال بالخادم لتأكيد الحجز.'
                    : 'Server connection error during booking confirmation.'
              }
            : m
        )
      );
    } finally {
      setConfirmingMsgId(null);
    }
  };

  const handleCardHandoffClick = (prep: AiPreparedBookingPayload) => {
    const finalName = (draftCustomerName || prep.customerName || '').trim();
    const finalPhone = (draftCustomerPhone || prep.customerPhone || '').trim();
    setIsOpen(false);
    onHandoffToCardCheckout({
      ...prep,
      customerName: finalName,
      customerPhone: finalPhone
    });
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`fixed bottom-20 md:bottom-6 ${
            isRtl ? 'left-4 md:left-6' : 'right-4 md:right-6'
          } z-40 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white shadow-2xl border border-cyan-400/40 transition-all cursor-pointer`}
          aria-label={uiText.assistantTitle}
        >
          <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </span>
          <span className="text-xs font-extrabold whitespace-nowrap">{uiText.assistantTitle}</span>
        </button>
      )}

      {/* AI Concierge Drawer / Panel */}
      {isOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className={`fixed bottom-20 md:bottom-6 ${
            isRtl ? 'left-3 right-3 sm:right-auto sm:left-6' : 'right-3 left-3 sm:left-auto sm:right-6'
          } z-50 sm:w-[420px] max-h-[78vh] flex flex-col bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in`}
        >
          {/* Header */}
          <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white truncate">
                  {uiText.assistantTitle}
                </div>
                <div className="text-[10px] text-cyan-300 flex items-center gap-1.5">
                  <span>{uiText.modeBadge}</span>
                  <span>·</span>
                  <span className="text-emerald-300 inline-flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3" />
                    {lang === 'ar' ? 'دفع آمن' : 'Secure Checkout'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: `welcome-reset-${Date.now()}`,
                      role: 'assistant',
                      text: uiText.welcome
                    }
                  ])
                }
                title={lang === 'ar' ? 'محادثة جديدة' : 'Reset chat'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-900">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {msg.text && (
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-cyan-600 text-white rounded-br-sm'
                          : 'bg-slate-950 border border-slate-800 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  )}

                  {/* Recommended Experiences Cards */}
                  {msg.recommendedExperiences && msg.recommendedExperiences.length > 0 && (
                    <div className="w-full space-y-2">
                      {msg.recommendedExperiences.map((exp) => (
                        <div
                          key={exp.catalogId}
                          className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center gap-2.5 hover:border-cyan-500/40 transition-colors"
                        >
                          {exp.imageUrl ? (
                            <img
                              src={exp.imageUrl}
                              alt={exp.title}
                              className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-800"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 text-cyan-400">
                              <Sparkles className="w-5 h-5" />
                            </div>
                          )}

                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="text-xs font-bold text-white truncate">{exp.title}</div>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                              {exp.city && (
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3 text-cyan-400" />
                                  {exp.city}
                                </span>
                              )}
                              <span>{exp.durationLabel}</span>
                              <span className="inline-flex items-center gap-0.5 text-amber-300">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {exp.ratingAvg}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-xs font-extrabold text-cyan-300 font-mono">
                                  {formatMoney(exp.finalUnitPrice, exp.currency)}
                                </span>
                                {exp.discountPercentApprox > 0 && exp.rawUnitPrice > exp.finalUnitPrice && (
                                  <span className="text-[10px] text-emerald-400 font-bold">
                                    -{exp.discountPercentApprox}%
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setIsOpen(false);
                                  onOpenExperience(exp.catalogId);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
                              >
                                {uiText.viewDetails}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Authoritative Prepared Booking Card */}
                  {msg.preparedBooking && (
                    <div className="w-full bg-slate-950 border border-cyan-500/40 rounded-2xl p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                          <Ticket className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span className="truncate">{msg.preparedBooking.title}</span>
                        </div>
                        {msg.confirmedBookingCode && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                            {msg.confirmedBookingCode}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>
                            {formatDateDDMMYYYY(msg.preparedBooking.tripDate)} ·{' '}
                            {msg.preparedBooking.slotLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span>
                            {msg.preparedBooking.adultsCount}{' '}
                            {lang === 'ar' ? 'بالغ' : 'Adults'}
                            {msg.preparedBooking.childrenCount > 0
                              ? ` · ${msg.preparedBooking.childrenCount} ${lang === 'ar' ? 'طفل' : 'Child'}`
                              : ''}
                          </span>
                        </div>
                      </div>

                      {/* Price Summary */}
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between text-slate-300">
                          <span>{lang === 'ar' ? 'طريقة الدفع:' : 'Payment:'}</span>
                          <span className="font-bold text-white">
                            {msg.preparedBooking.paymentMethod === 'online_card'
                              ? lang === 'ar'
                                ? 'بطاقة إلكترونية (دفع آمن)'
                                : 'Online Card (Secure Checkout)'
                              : msg.preparedBooking.paymentMethod === 'deposit'
                                ? lang === 'ar'
                                  ? 'عربون 30%'
                                  : '30% Deposit'
                                : lang === 'ar'
                                  ? 'نقداً عند التحرك'
                                  : 'Cash on Pickup'}
                          </span>
                        </div>
                        {msg.preparedBooking.promoCode && msg.preparedBooking.pricingBreakdown.promoSaved > 0 && (
                          <div className="flex items-center justify-between text-emerald-300">
                            <span>
                              {lang === 'ar' ? 'خصم كود' : 'Promo'} ({msg.preparedBooking.promoCode}):
                            </span>
                            <span className="font-mono font-bold">
                              -
                              {formatMoney(
                                msg.preparedBooking.pricingBreakdown.promoSaved,
                                msg.preparedBooking.pricingBreakdown.currency
                              )}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between border-t border-slate-800 pt-1.5 text-xs font-extrabold text-cyan-300">
                          <span>{lang === 'ar' ? 'الإجمالي المعتمد:' : 'Verified Total:'}</span>
                          <span className="font-mono">
                            {formatMoney(
                              msg.preparedBooking.pricingBreakdown.total,
                              msg.preparedBooking.pricingBreakdown.currency
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Availability warning if any */}
                      {!msg.preparedBooking.availabilityOk && msg.preparedBooking.availabilityError && (
                        <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-2.5 text-[11px] text-amber-200 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <div className="space-y-1.5">
                            <p>{msg.preparedBooking.availabilityError}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                onOpenExperience(msg.preparedBooking!.catalogId);
                              }}
                              className="underline font-bold text-amber-300 cursor-pointer"
                            >
                              {uiText.viewDetails}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Collect customer name/phone inline if missing */}
                      {msg.preparedBooking.availabilityOk &&
                        !msg.confirmedBookingCode &&
                        (!msg.preparedBooking.customerName || !msg.preparedBooking.customerPhone) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <input
                              type="text"
                              value={draftCustomerName}
                              onChange={(e) => setDraftCustomerName(e.target.value)}
                              placeholder={lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                            />
                            <input
                              type="tel"
                              dir="ltr"
                              value={draftCustomerPhone}
                              onChange={(e) => setDraftCustomerPhone(e.target.value)}
                              placeholder={lang === 'ar' ? 'رقم الهاتف / واتساب *' : 'Phone / WhatsApp *'}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        )}

                      {msg.errorText && (
                        <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
                          {msg.errorText}
                        </div>
                      )}

                      {/* Safe Action Buttons */}
                      {msg.confirmedBookingCode ? (
                        <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-xl p-2.5 text-[11px] text-emerald-200 flex items-center gap-2 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>
                            {lang === 'ar'
                              ? `تم تأكيد الحجز وإصدار التذكرة رقم ${msg.confirmedBookingCode}`
                              : `Booking confirmed! Code: ${msg.confirmedBookingCode}`}
                          </span>
                        </div>
                      ) : msg.preparedBooking.paymentMethod === 'online_card' ? (
                        <div className="space-y-2">
                          <div className="bg-emerald-950/50 border border-emerald-700/40 rounded-xl p-2 text-[10px] text-emerald-200 flex items-start gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{uiText.cardSafetyNotice}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCardHandoffClick(msg.preparedBooking!)}
                            className="w-full py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>{uiText.cardCheckoutBtn}</span>
                          </button>
                        </div>
                      ) : (
                        msg.preparedBooking.availabilityOk && (
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              disabled={confirmingMsgId === msg.id}
                              onClick={() =>
                                handleConfirmNonCardBooking(msg.id, msg.preparedBooking!)
                              }
                              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {confirmingMsgId === msg.id
                                  ? lang === 'ar'
                                    ? 'جاري تأكيد الحجز...'
                                    : 'Confirming...'
                                  : uiText.confirmBookingBtn}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCardHandoffClick({
                                  ...msg.preparedBooking!,
                                  paymentMethod: 'online_card'
                                })
                              }
                              className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
                              <span>
                                {lang === 'ar'
                                  ? 'أو الدفع بالبطاقة عبر صفحة الدفع الآمنة'
                                  : 'Or pay by card on secure checkout'}
                              </span>
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-start">
                <div className="bg-slate-950 border border-slate-800 rounded-2xl px-3.5 py-2 text-xs text-cyan-300 animate-pulse">
                  {lang === 'ar' ? 'جاري البحث وترشيح أنسب الاختيارات...' : 'Searching best options...'}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Starter Quick Chips */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-slate-950/60 border-t border-slate-800/80 flex flex-wrap gap-1.5">
              {uiText.starters.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(promptText)}
                  className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-slate-700 transition-colors cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="bg-slate-950 border-t border-slate-800 p-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={uiText.placeholder}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{uiText.sendLabel}</span>
            </button>
          </form>
        </div>
      )}
    </>
  );
};
