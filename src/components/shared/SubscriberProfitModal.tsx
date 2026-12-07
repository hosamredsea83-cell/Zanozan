import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Coins,
  FileText,
  Globe,
  ImagePlus,
  ListChecks,
  Lock,
  MapPin,
  Percent,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Video,
  X
} from 'lucide-react';
import type {
  Activity,
  ActivityMediaItem,
  CentralCategoryType,
  Waypoint
} from '../../types/activity';
import type { TripRecord } from '../../types/trip';
import {
  computeSubscriberResalePreview,
  DEFAULT_RESALE_CHANNELS,
  resolveResaleEntryChannels,
  type ResaleChannels,
  type SubscriberActivityProfitEntry,
  type SubscriberResaleActivityOverrides,
  type UpsertSubscriberResaleInput
} from '../../hooks/useSubscriberResaleStore';
import { DeviceFilePickerButton } from './DeviceFilePickerButton';
import { extractYouTubeThumbnailUrl } from '../../utils/activityDisplayHelpers';

interface SubscriberProfitModalProps {
  open: boolean;
  item: (Activity | TripRecord) | null;
  itemKind: 'activity' | 'trip';
  existingEntry?: SubscriberActivityProfitEntry;
  onClose: () => void;
  onSave: (input: UpsertSubscriberResaleInput) => void;
  onRemove?: (activityId: string, activityName?: string) => void;
}

type ModalTab = 'pricing_channels' | 'media' | 'details' | 'itinerary_policy';

const listToLines = (arr?: string[]): string => (arr || []).join('\n');
const linesToList = (text: string): string[] =>
  text
    .split(/[\n،,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const WAYPOINT_TYPE_LABELS: Array<{ value: Waypoint['type']; label: string }> = [
  { value: 'departure', label: 'نقطة الانطلاق' },
  { value: 'stopover', label: 'محطة توقف / استراحة' },
  { value: 'sightseeing', label: 'مزار / نقطة نشاط' },
  { value: 'return', label: 'نقطة العودة' }
];

const CATEGORY_OPTIONS: Array<{ value: CentralCategoryType; label: string }> = [
  { value: 'yacht', label: 'يخوت بحرية فاخرة' },
  { value: 'marine_trip', label: 'رحلات بحرية' },
  { value: 'safari', label: 'سفاري وصحراء' },
  { value: 'diving', label: 'غوص وسكوبا' },
  { value: 'horse_riding', label: 'خيول وشواطئ' },
  { value: 'general', label: 'نشاط سياحي عام' }
];

export const SubscriberProfitModal: React.FC<SubscriberProfitModalProps> = ({
  open,
  item,
  itemKind,
  existingEntry,
  onClose,
  onSave,
  onRemove
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('pricing_channels');
  const [enabled, setEnabled] = useState(true);
  const [profitType, setProfitType] = useState<'fixed' | 'percentage'>('fixed');
  const [profitValueEGP, setProfitValueEGP] = useState<string>('150');
  const [profitValueEUR, setProfitValueEUR] = useState<string>('5');

  // Channels
  const [channels, setChannels] = useState<ResaleChannels>({ ...DEFAULT_RESALE_CHANNELS });

  // Media
  const [media, setMedia] = useState<ActivityMediaItem[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newImageTitle, setNewImageTitle] = useState('');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newYoutubeTitle, setNewYoutubeTitle] = useState('');

  // Details
  const [name, setName] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<CentralCategoryType>('general');
  const [tripNature, setTripNature] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [primarySite, setPrimarySite] = useState('');
  const [durDays, setDurDays] = useState('0');
  const [durHours, setDurHours] = useState('3');
  const [durMinutes, setDurMinutes] = useState('0');
  const [highlightsText, setHighlightsText] = useState('');
  const [knowBeforeText, setKnowBeforeText] = useState('');
  const [whatToBringText, setWhatToBringText] = useState('');
  const [notAllowedText, setNotAllowedText] = useState('');

  // Itinerary, Inclusions, Logistics & Policy
  const [itinerary, setItinerary] = useState<Waypoint[]>([]);
  const [mealsText, setMealsText] = useState('');
  const [drinksText, setDrinksText] = useState('');
  const [equipmentText, setEquipmentText] = useState('');
  const [guideLangText, setGuideLangText] = useState('');
  const [notIncludedText, setNotIncludedText] = useState('');

  const [requiresTransfer, setRequiresTransfer] = useState(false);
  const [transferProvidedByOwner, setTransferProvidedByOwner] = useState(true);
  const [pickupPoint, setPickupPoint] = useState('');
  const [dropoffPoint, setDropoffPoint] = useState('');
  const [passengerCapacity, setPassengerCapacity] = useState('0');

  const [policyName, setPolicyName] = useState('');
  const [fullRefundHours, setFullRefundHours] = useState('24');
  const [partialRefundPct, setPartialRefundPct] = useState('50');
  const [partialRefundHours, setPartialRefundHours] = useState('12');
  const [policyTerms, setPolicyTerms] = useState('');
  const [minAge, setMinAge] = useState('0');
  const [attireGearNotes, setAttireGearNotes] = useState('');
  const [safetyInstructions, setSafetyInstructions] = useState('');

  const populateFieldsFromItem = (
    srcItem: Activity | TripRecord,
    ov?: SubscriberResaleActivityOverrides
  ) => {
    setMedia(
      (ov?.media && ov.media.length > 0 ? ov.media : srcItem.media || []).map((m, idx) => ({
        ...m,
        order: idx + 1
      }))
    );
    setName(ov?.name ?? srcItem.name ?? '');
    setSummary(ov?.summary ?? srcItem.summary ?? '');
    setDescription(ov?.description ?? srcItem.description ?? '');
    setPrimaryCategory(ov?.primaryCategory || srcItem.primaryCategory || 'general');
    setTripNature(ov?.tripNature ?? srcItem.tripNature ?? '');
    setCountry(ov?.location?.country ?? srcItem.location?.country ?? 'مصر');
    setCity(ov?.location?.city ?? srcItem.location?.city ?? '');
    setPrimarySite(ov?.location?.primarySite ?? srcItem.location?.primarySite ?? '');
    const dur = ov?.duration || srcItem.duration || { days: 0, hours: 3, minutes: 0 };
    setDurDays(String(dur.days ?? 0));
    setDurHours(String(dur.hours ?? 0));
    setDurMinutes(String(dur.minutes ?? 0));
    setHighlightsText(listToLines(ov?.highlights ?? srcItem.highlights));
    setKnowBeforeText(
      listToLines(ov?.knowBeforeYouGo ?? srcItem.knowBeforeYouGo ?? srcItem.importantInfo)
    );
    setWhatToBringText(listToLines(ov?.whatToBring ?? srcItem.whatToBring));
    setNotAllowedText(listToLines(ov?.notAllowed ?? srcItem.notAllowed));

    setItinerary(
      (ov?.location?.itinerary ?? srcItem.location?.itinerary ?? []).map((w, idx) => ({
        ...w,
        order: idx + 1
      }))
    );

    const inc = ov?.inclusions || srcItem.inclusions;
    setMealsText(listToLines(inc?.meals));
    setDrinksText(listToLines(inc?.drinks));
    setEquipmentText(listToLines(inc?.equipmentProvided));
    setGuideLangText(listToLines(inc?.guideLanguage));
    setNotIncludedText(listToLines(inc?.notIncluded));

    const log = ov?.logistics || srcItem.logistics;
    setRequiresTransfer(Boolean(log?.requiresTransfer));
    setTransferProvidedByOwner(log?.transferProvidedByOwner ?? true);
    setPickupPoint(log?.pickupPoint || '');
    setDropoffPoint(log?.dropoffPoint || '');
    setPassengerCapacity(String(log?.passengerCapacity ?? 0));

    const pol = ov?.cancellationPolicy || srcItem.cancellationPolicy;
    setPolicyName(pol?.name || 'سياسة إلغاء مرنة');
    setFullRefundHours(String(pol?.fullRefundHoursNotice ?? 24));
    setPartialRefundPct(String(pol?.partialRefundPercentage ?? 50));
    setPartialRefundHours(String(pol?.partialRefundHoursNotice ?? 12));
    setPolicyTerms(pol?.customTerms || '');

    const safe = ov?.safetyRules || srcItem.safetyRules;
    setMinAge(String(safe?.minAge ?? 0));
    setAttireGearNotes(safe?.attireGearNotes || '');
    setSafetyInstructions(safe?.safetyInstructions || '');
  };

  useEffect(() => {
    if (!open || !item) return;
    setActiveTab('pricing_channels');
    if (existingEntry) {
      setEnabled(existingEntry.enabled);
      setProfitType(existingEntry.profitType);
      setProfitValueEGP(String(existingEntry.profitValueEGP));
      setProfitValueEUR(String(existingEntry.profitValueEUR));
      setChannels(resolveResaleEntryChannels(existingEntry));
      populateFieldsFromItem(item, existingEntry.customOverrides);
    } else {
      setEnabled(true);
      setProfitType('fixed');
      setProfitValueEGP('150');
      setProfitValueEUR('5');
      setChannels({ ...DEFAULT_RESALE_CHANNELS });
      populateFieldsFromItem(item, undefined);
    }
    setNewImageUrl('');
    setNewImageTitle('');
    setNewYoutubeUrl('');
    setNewYoutubeTitle('');
  }, [open, item?.id, existingEntry]);

  const numEgp = Math.max(0, Number(profitValueEGP) || 0);
  const numEur = Math.max(0, Number(profitValueEUR) || 0);

  const preview = useMemo(() => {
    if (!item) return null;
    return computeSubscriberResalePreview(item, profitType, numEgp, numEur);
  }, [item, profitType, numEgp, numEur]);

  if (!open || !item || !preview) return null;

  const coverUrl =
    media.find((m) => m.isCover && m.type === 'image')?.url ||
    media.find((m) => m.type === 'image')?.url ||
    item.media?.find((m) => m.isCover && m.type === 'image')?.url ||
    item.media?.find((m) => m.type === 'image')?.url;

  const selectedChannelsCount = Object.values(channels).filter(Boolean).length;

  const handleSetCover = (id: string) => {
    setMedia((prev) =>
      prev.map((m) => ({
        ...m,
        isCover: m.id === id
      }))
    );
  };

  const handleMoveMedia = (idx: number, dir: -1 | 1) => {
    setMedia((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy.map((m, i) => ({ ...m, order: i + 1 }));
    });
  };

  const handleDeleteMedia = (id: string) => {
    setMedia((prev) => {
      const filtered = prev.filter((m) => m.id !== id);
      if (filtered.length > 0 && !filtered.some((m) => m.isCover && m.type === 'image')) {
        const firstImgIdx = filtered.findIndex((m) => m.type === 'image');
        if (firstImgIdx >= 0) {
          filtered[firstImgIdx] = { ...filtered[firstImgIdx], isCover: true };
        }
      }
      return filtered.map((m, i) => ({ ...m, order: i + 1 }));
    });
  };

  const handleAddImageUrl = () => {
    const url = newImageUrl.trim();
    if (!url) return;
    setMedia((prev) => [
      ...prev,
      {
        id: `resale-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url,
        title: newImageTitle.trim() || name || item.name,
        isCover: !prev.some((m) => m.isCover && m.type === 'image'),
        order: prev.length + 1,
        fileSizeBytes: 0,
        type: 'image'
      }
    ]);
    setNewImageUrl('');
    setNewImageTitle('');
  };

  const handleAddYoutube = () => {
    const url = newYoutubeUrl.trim();
    if (!url) return;
    setMedia((prev) => [
      ...prev,
      {
        id: `resale-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url,
        title: newYoutubeTitle.trim() || `فيديو: ${name || item.name}`,
        isCover: false,
        order: prev.length + 1,
        fileSizeBytes: 0,
        type: 'video',
        videoSource: 'youtube',
        youtubeUrl: url
      }
    ]);
    setNewYoutubeUrl('');
    setNewYoutubeTitle('');
  };

  const handleAddWaypoint = () => {
    setItinerary((prev) => [
      ...prev,
      {
        id: `resale-wp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: 'محطة جديدة',
        type: 'sightseeing',
        order: prev.length + 1,
        durationMinutes: 45,
        description: ''
      }
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeChannels: ResaleChannels =
      selectedChannelsCount > 0
        ? channels
        : { ...DEFAULT_RESALE_CHANNELS, ownerStorefront: true };

    const customOverrides: SubscriberResaleActivityOverrides = {
      name: name.trim() || item.name,
      summary: summary.trim(),
      description: description.trim() || item.description,
      primaryCategory,
      tripNature: tripNature.trim(),
      duration: {
        days: Math.max(0, Number(durDays) || 0),
        hours: Math.max(0, Number(durHours) || 0),
        minutes: Math.max(0, Number(durMinutes) || 0)
      },
      location: {
        country: country.trim() || item.location.country,
        city: city.trim() || item.location.city,
        primarySite: primarySite.trim() || item.location.primarySite,
        itinerary: itinerary.map((w, idx) => ({ ...w, order: idx + 1 }))
      },
      highlights: linesToList(highlightsText),
      knowBeforeYouGo: linesToList(knowBeforeText),
      whatToBring: linesToList(whatToBringText),
      notAllowed: linesToList(notAllowedText),
      media: media.length > 0 ? media : item.media,
      inclusions: {
        meals: linesToList(mealsText),
        drinks: linesToList(drinksText),
        equipmentProvided: linesToList(equipmentText),
        guideLanguage: linesToList(guideLangText),
        notIncluded: linesToList(notIncludedText)
      },
      logistics: {
        requiresTransfer,
        transferProvidedByOwner,
        pickupPoint: pickupPoint.trim(),
        dropoffPoint: dropoffPoint.trim(),
        passengerCapacity: Math.max(0, Number(passengerCapacity) || 0)
      },
      cancellationPolicy: {
        id: item.cancellationPolicy?.id || 'custom-resale-policy',
        isPlatformDefault: false,
        name: policyName.trim() || 'سياسة إلغاء مرنة',
        fullRefundHoursNotice: Math.max(0, Number(fullRefundHours) || 0),
        partialRefundPercentage: Math.min(100, Math.max(0, Number(partialRefundPct) || 0)),
        partialRefundHoursNotice: Math.max(0, Number(partialRefundHours) || 0),
        customTerms: policyTerms.trim()
      },
      safetyRules: {
        minAge: Math.max(0, Number(minAge) || 0),
        clientPrerequisites: item.safetyRules?.clientPrerequisites || [],
        attireGearNotes: attireGearNotes.trim(),
        safetyInstructions: safetyInstructions.trim(),
        hasGuideSupervisor: item.safetyRules?.hasGuideSupervisor ?? true,
        insuranceCoverage: item.safetyRules?.insuranceCoverage || '',
        additionalNotes: item.safetyRules?.additionalNotes
      },
      channels: safeChannels
    };

    onSave({
      activityId: item.id,
      activityKind: itemKind,
      activityName: customOverrides.name || item.name,
      enabled,
      profitType,
      profitValueEGP: numEgp,
      profitValueEUR: numEur,
      customOverrides
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700 rounded-2xl flex flex-col shadow-2xl text-right overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={name || item.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                تخصيص النشاط وإضافة هامش الربح وقنوات العرض
              </h3>
              <div className="text-xs text-cyan-300 font-semibold truncate mt-0.5">
                {name || item.name}
              </div>
              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                <span>المشترك الأصلي (محمي السعر): {item.owner?.companyName || item.owner?.name}</span>
                {city && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      {city}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => populateFieldsFromItem(item, undefined)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              title="استعادة الصور والبيانات الأصلية مع الإبقاء على ربحك"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">استعادة البيانات الأصلية</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950/40 flex flex-wrap items-center gap-2 shrink-0">
          {[
            { id: 'pricing_channels' as const, label: 'الربح والقنوات', icon: TrendingUp },
            { id: 'media' as const, label: `الصور والفيديو (${media.length})`, icon: Camera },
            { id: 'details' as const, label: 'البيانات والوصف والموقع', icon: FileText },
            { id: 'itinerary_policy' as const, label: 'البرنامج والمشمولات والسياسة', icon: ListChecks }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'pricing_channels' && (
            <div className="space-y-4">
              {/* Enable toggle */}
              <label className="flex items-center justify-between gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-white">
                    تفعيل عرض هذا النشاط باسمك وبهامش ربحك الخاص
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    يظهر النشاط في القنوات التي تختارها أدناه بالصور والبيانات التي عدلتها والسعر شامل ربحك.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
                />
              </label>

              {/* LOCKED Original Owner Base Price */}
              <div className="bg-amber-950/20 border border-amber-500/40 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>السعر الأساسي للمشترك الأصلي (محمي ومغلق — غير قابل للتعديل)</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                    للقراءة فقط
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  يحق لك تعديل الصور والاسم والوصف والموقع والبرنامج وقنوات العرض بحرية كاملة، بينما يبقى سعر الأساس/الجملة الذي حدده المشترك الأصلي ثابتاً وتُحتسب إضافتك كهامش ربح فوقه.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono tabular-nums pt-1">
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="font-sans text-slate-400">
                      سعر الأساس (مصري):
                    </span>
                    <span className="font-bold text-white">
                      {preview.baseCostEGP.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="font-sans text-slate-400">
                      سعر الأساس (أجنبي):
                    </span>
                    <span className="font-bold text-white">
                      €{preview.baseCostEUR.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Profit Type & Inputs */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-200 block">
                    إضافة هامش ربحك الخاص فوق سعر المشترك الأصلي:
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfitType('fixed');
                        if (profitType === 'percentage') {
                          setProfitValueEGP('150');
                          setProfitValueEUR('5');
                        }
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        profitType === 'fixed'
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>مبلغ ربح ثابت (ج.م / €)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfitType('percentage');
                        if (profitType === 'fixed') {
                          setProfitValueEGP('15');
                          setProfitValueEUR('15');
                        }
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        profitType === 'percentage'
                          ? 'bg-cyan-600 text-white border-cyan-400'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>نسبة مئوية (%)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1.5">
                      {profitType === 'fixed'
                        ? 'ربحك المضاف للمصريين (ج.م) *'
                        : 'نسبة ربحك للمصريين (%) *'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step={profitType === 'fixed' ? '10' : '1'}
                      value={profitValueEGP}
                      onChange={(e) => setProfitValueEGP(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 font-mono text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1.5">
                      {profitType === 'fixed'
                        ? 'ربحك المضاف للأجانب (€) *'
                        : 'نسبة ربحك للأجانب (%) *'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={profitValueEUR}
                      onChange={(e) => setProfitValueEUR(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 font-mono text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Live Financial Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono tabular-nums pt-1">
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1 text-xs">
                    <div className="font-sans text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>فئة المصريين (EGP)</span>
                      <span className="text-[10px] text-cyan-300">
                        {preview.usesB2BRateEGP ? 'تكلفة جملة B2B' : 'السعر الأساسي'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span className="font-sans">التكلفة الثابتة عليك:</span>
                      <span>{preview.baseCostEGP.toLocaleString()} ج.م</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
                      <span className="font-sans">+ ربحك الخاص:</span>
                      <span>+{preview.profitAmountEGP.toLocaleString()} ج.م</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-white font-extrabold pt-1 border-t border-slate-800">
                      <span className="font-sans">السعر النهائي لعميلك:</span>
                      <span>{preview.finalSellEGP.toLocaleString()} ج.م</span>
                    </div>
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1 text-xs">
                    <div className="font-sans text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>فئة الأجانب (€ EUR)</span>
                      <span className="text-[10px] text-cyan-300">
                        {preview.usesB2BRateEUR ? 'تكلفة جملة B2B' : 'السعر الأساسي'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span className="font-sans">التكلفة الثابتة عليك:</span>
                      <span>€{preview.baseCostEUR.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
                      <span className="font-sans">+ ربحك الخاص:</span>
                      <span>+€{preview.profitAmountEUR.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-white font-extrabold pt-1 border-t border-slate-800">
                      <span className="font-sans">السعر النهائي لعميلك:</span>
                      <span>€{preview.finalSellEUR.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Distribution Channels Selector */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-cyan-400" />
                      <span>قنوات عرض النشاط الخاصة بك (اختر أين يظهر النشاط بعد التعديل)</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      يمكنك عرض هذا النشاط في موقعك/صفحتك الخاصة أو على منصة SanoSa العامة أو كليهما معاً.
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-cyan-300 font-bold">
                    {selectedChannelsCount} قناة محددة
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {[
                    {
                      key: 'ownerStorefront' as const,
                      title: 'صفحة وموقع المشترك الخاص',
                      desc: 'يظهر لعملاء شركتك وفي صفحة واجهة متجرك الخاصة',
                      icon: Store
                    },
                    {
                      key: 'tourismMarketplace' as const,
                      title: 'منصة SanoSa العامة (سوق المنصة)',
                      desc: 'يظهر في الصفحة الرئيسية لعملاء المنصة العموميين باسم شركتك',
                      icon: Globe
                    },
                    {
                      key: 'b2cCustomers' as const,
                      title: 'بوابة الحجز المباشر للسياح B2C',
                      desc: 'متاح لعملاء المنصة والشركات عبر الحجز المباشر',
                      icon: CheckCircle2
                    },
                    {
                      key: 'mobileApp' as const,
                      title: 'تطبيق الموبايل والسياح',
                      desc: 'يظهر ضمن عروض تطبيق الجوال للسياح',
                      icon: Smartphone
                    },
                    {
                      key: 'b2bAgencies' as const,
                      title: 'شبكة الوكلاء والشركات B2B',
                      desc: 'يتاح ضمن سوق الوكلاء وشركاء التوزيع التجاريين',
                      icon: Building2
                    }
                  ].map((ch) => {
                    const Icon = ch.icon;
                    const checked = Boolean(channels[ch.key]);
                    return (
                      <label
                        key={ch.key}
                        className={`rounded-xl border p-3 flex items-start gap-2.5 cursor-pointer transition-colors ${
                          checked
                            ? 'bg-cyan-950/40 border-cyan-500/60 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setChannels((prev) => ({
                              ...prev,
                              [ch.key]: e.target.checked
                            }))
                          }
                          className="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-950 text-cyan-500 focus:ring-cyan-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold flex items-center gap-1.5">
                            <Icon className={`w-3.5 h-3.5 shrink-0 ${checked ? 'text-cyan-400' : 'text-slate-400'}`} />
                            <span>{ch.title}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{ch.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div className="space-y-4">
              {/* Upload / Add Media */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-cyan-400" />
                      <span>تخصيص معرض الصور والفيديوهات لنسختك من النشاط</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      ارفع صوراً من جهازك أو أضف روابط صور أو فيديوهات يوتيوب، وحدد صورة الغلاف الرئيسية أو احذف ما لا يناسب عرضك.
                    </p>
                  </div>
                  <DeviceFilePickerButton
                    label="رفع صورة من الجهاز"
                    accept="image/*"
                    showImagePreview={false}
                    onFileSelected={(file) => {
                      setMedia((prev) => [
                        ...prev,
                        {
                          id: `resale-file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          url: file.dataUrl,
                          title: file.fileName.replace(/\.[^/.]+$/, ''),
                          isCover: !prev.some((m) => m.isCover && m.type === 'image'),
                          order: prev.length + 1,
                          fileSizeBytes: file.sizeBytes,
                          type: 'image'
                        }
                      ]);
                    }}
                  />
                </div>

                {/* Add Image by URL */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                  <input
                    type="url"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="أو الصق رابط صورة مباشر (https://...)"
                    className="sm:col-span-6 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                    dir="ltr"
                  />
                  <input
                    type="text"
                    value={newImageTitle}
                    onChange={(e) => setNewImageTitle(e.target.value)}
                    placeholder="وصف مختصر للصورة (اختياري)"
                    className="sm:col-span-4 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>إضافة صورة</span>
                  </button>
                </div>

                {/* Add YouTube video */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs pt-2 border-t border-slate-800/70">
                  <input
                    type="url"
                    value={newYoutubeUrl}
                    onChange={(e) => setNewYoutubeUrl(e.target.value)}
                    placeholder="رابط فيديو YouTube (https://youtube.com/...)"
                    className="sm:col-span-6 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                    dir="ltr"
                  />
                  <input
                    type="text"
                    value={newYoutubeTitle}
                    onChange={(e) => setNewYoutubeTitle(e.target.value)}
                    placeholder="عنوان الفيديو (اختياري)"
                    className="sm:col-span-4 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddYoutube}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-rose-300 font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>إضافة فيديو</span>
                  </button>
                </div>
              </div>

              {/* Current Media Grid */}
              {media.length === 0 ? (
                <div className="bg-slate-950/50 border border-dashed border-slate-700 rounded-xl p-8 text-center text-xs text-slate-400">
                  لا توجد صور حالياً — أضف صوراً جديدة أو استعد صور النشاط الأصلية.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {media.map((m, idx) => {
                    const thumb =
                      m.type === 'video'
                        ? extractYouTubeThumbnailUrl(m.youtubeUrl || m.url)
                        : m.url;
                    return (
                      <div
                        key={m.id}
                        className={`bg-slate-950 border rounded-xl overflow-hidden flex flex-col ${
                          m.isCover ? 'border-cyan-400 ring-1 ring-cyan-400/60' : 'border-slate-800'
                        }`}
                      >
                        <div className="aspect-[16/10] bg-slate-900 relative overflow-hidden">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={m.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-500">
                              <Video className="w-6 h-6" />
                            </div>
                          )}
                          {m.type === 'video' && (
                            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/35 pointer-events-none">
                              <Play className="w-6 h-6 text-white fill-current" />
                            </div>
                          )}
                          {m.isCover && (
                            <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px] font-bold">
                              صورة الغلاف
                            </span>
                          )}
                        </div>

                        <div className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                          <input
                            type="text"
                            value={m.title}
                            onChange={(e) =>
                              setMedia((prev) =>
                                prev.map((it) =>
                                  it.id === m.id ? { ...it, title: e.target.value } : it
                                )
                              )
                            }
                            className="flex-1 min-w-0 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 focus:outline-none focus:border-cyan-500"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            {m.type === 'image' && !m.isCover && (
                              <button
                                type="button"
                                onClick={() => handleSetCover(m.id)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-slate-300 hover:text-white cursor-pointer"
                                title="تعيين كغلاف"
                              >
                                <Star className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveMedia(idx, -1)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                              title="تقديم"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === media.length - 1}
                              onClick={() => handleMoveMedia(idx, 1)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
                              title="تأخير"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(m.id)}
                              className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-700 text-rose-300 hover:text-white cursor-pointer"
                              title="حذف"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'details' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-300 mb-1">
                    اسم النشاط / الرحلة المعروض لعملائك *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">التصنيف الرئيسي</label>
                  <select
                    value={primaryCategory}
                    onChange={(e) => setPrimaryCategory(e.target.value as CentralCategoryType)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">طبيعة الرحلة / النشاط</label>
                  <input
                    type="text"
                    value={tripNature}
                    onChange={(e) => setTripNature(e.target.value)}
                    placeholder="مثال: جماعية / خاصة / عائلية"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-300 mb-1">الوصف المختصر (ملخص البطاقة)</label>
                  <input
                    type="text"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-300 mb-1">الوصف التفصيلي للنشاط</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500 leading-relaxed"
                  />
                </div>
              </div>

              {/* Location & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">الدولة</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">المدينة / الوجهة</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">الموقع الرئيسي</label>
                  <input
                    type="text"
                    value={primarySite}
                    onChange={(e) => setPrimarySite(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">المدة (أيام)</label>
                  <input
                    type="number"
                    min="0"
                    value={durDays}
                    onChange={(e) => setDurDays(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">المدة (ساعات)</label>
                  <input
                    type="number"
                    min="0"
                    value={durHours}
                    onChange={(e) => setDurHours(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">المدة (دقائق)</label>
                  <input
                    type="number"
                    min="0"
                    value={durMinutes}
                    onChange={(e) => setDurMinutes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Highlights & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    أبرز المميزات (سطر لكل ميزة)
                  </label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    معلومات هامة قبل الحجز (سطر لكل بند)
                  </label>
                  <textarea
                    rows={3}
                    value={knowBeforeText}
                    onChange={(e) => setKnowBeforeText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    ما يُنصح بإحضاره (سطر لكل بند)
                  </label>
                  <textarea
                    rows={2}
                    value={whatToBringText}
                    onChange={(e) => setWhatToBringText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">
                    الممنوعات / المحظورات (سطر لكل بند)
                  </label>
                  <textarea
                    rows={2}
                    value={notAllowedText}
                    onChange={(e) => setNotAllowedText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'itinerary_policy' && (
            <div className="space-y-5 text-xs">
              {/* Itinerary */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white">خط سير النشاط والمحطات ({itinerary.length})</h4>
                  <button
                    type="button"
                    onClick={handleAddWaypoint}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة محطة</span>
                  </button>
                </div>

                {itinerary.length === 0 ? (
                  <p className="text-slate-400 text-[11px]">لا توجد محطات خط سير مضافة بعد.</p>
                ) : (
                  <div className="space-y-2.5">
                    {itinerary.map((wp, idx) => (
                      <div
                        key={wp.id}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={wp.name}
                          onChange={(e) =>
                            setItinerary((prev) =>
                              prev.map((w, i) => (i === idx ? { ...w, name: e.target.value } : w))
                            )
                          }
                          placeholder="اسم المحطة"
                          className="sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                        />
                        <select
                          value={wp.type}
                          onChange={(e) =>
                            setItinerary((prev) =>
                              prev.map((w, i) =>
                                i === idx ? { ...w, type: e.target.value as Waypoint['type'] } : w
                              )
                            )
                          }
                          className="sm:col-span-3 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white"
                        >
                          {WAYPOINT_TYPE_LABELS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0"
                          value={wp.durationMinutes ?? 30}
                          onChange={(e) =>
                            setItinerary((prev) =>
                              prev.map((w, i) =>
                                i === idx
                                  ? { ...w, durationMinutes: Math.max(0, Number(e.target.value) || 0) }
                                  : w
                              )
                            )
                          }
                          placeholder="المدة (د)"
                          className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 font-mono text-white"
                        />
                        <input
                          type="text"
                          value={wp.description || ''}
                          onChange={(e) =>
                            setItinerary((prev) =>
                              prev.map((w, i) =>
                                i === idx ? { ...w, description: e.target.value } : w
                              )
                            )
                          }
                          placeholder="ملاحظة المحطة"
                          className="sm:col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setItinerary((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="sm:col-span-1 p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-700 text-rose-300 hover:text-white flex items-center justify-center cursor-pointer"
                          title="حذف المحطة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Inclusions & Exclusions */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 font-bold text-white">المشمولات والمستبعدات</div>
                <div>
                  <label className="block text-slate-300 mb-1">الوجبات المشمولة (سطر أو فاصلة)</label>
                  <textarea
                    rows={2}
                    value={mealsText}
                    onChange={(e) => setMealsText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">المشروبات المشمولة</label>
                  <textarea
                    rows={2}
                    value={drinksText}
                    onChange={(e) => setDrinksText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">المعدات المتوفرة</label>
                  <textarea
                    rows={2}
                    value={equipmentText}
                    onChange={(e) => setEquipmentText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">لغات الإرشاد المتاحة</label>
                  <textarea
                    rows={2}
                    value={guideLangText}
                    onChange={(e) => setGuideLangText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">غير مشمول بالسعر (المستبعدات)</label>
                  <textarea
                    rows={2}
                    value={notIncludedText}
                    onChange={(e) => setNotIncludedText(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>

              {/* Logistics & Cancellation / Safety */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>اللوجستيات وسياسة الإلغاء والسلامة</span>
                  </span>
                  <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiresTransfer}
                      onChange={(e) => setRequiresTransfer(e.target.checked)}
                      className="rounded border-slate-600 bg-slate-900 text-cyan-500"
                    />
                    <span>يشمل خدمة الانتقالات</span>
                  </label>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">نقطة الالتقاء / التحرك</label>
                  <input
                    type="text"
                    value={pickupPoint}
                    onChange={(e) => setPickupPoint(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">نقطة العودة / النزول</label>
                  <input
                    type="text"
                    value={dropoffPoint}
                    onChange={(e) => setDropoffPoint(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">اسم سياسة الإلغاء</label>
                  <input
                    type="text"
                    value={policyName}
                    onChange={(e) => setPolicyName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-300 mb-1 text-[11px]">استرداد كامل (س)</label>
                    <input
                      type="number"
                      min="0"
                      value={fullRefundHours}
                      onChange={(e) => setFullRefundHours(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1 text-[11px]">نسبة جزئي %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={partialRefundPct}
                      onChange={(e) => setPartialRefundPct(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1 text-[11px]">حد أدنى س</label>
                    <input
                      type="number"
                      min="0"
                      value={partialRefundHours}
                      onChange={(e) => setPartialRefundHours(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-2 font-mono text-white"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">شروط إلغاء إضافية</label>
                  <input
                    type="text"
                    value={policyTerms}
                    onChange={(e) => setPolicyTerms(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">الحد الأدنى للعمر</label>
                  <input
                    type="number"
                    min="0"
                    value={minAge}
                    onChange={(e) => setMinAge(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">ملاحظات الملابس والمعدات الشخصية</label>
                  <input
                    type="text"
                    value={attireGearNotes}
                    onChange={(e) => setAttireGearNotes(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 mb-1">تعليمات السلامة</label>
                  <textarea
                    rows={2}
                    value={safetyInstructions}
                    onChange={(e) => setSafetyInstructions(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/75 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {existingEntry && onRemove ? (
            <button
              type="button"
              onClick={() => {
                onRemove(item.id, item.name);
                onClose();
              }}
              className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/50 text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>إلغاء تحديد النشاط</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ التعديلات والربح والقنوات</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
