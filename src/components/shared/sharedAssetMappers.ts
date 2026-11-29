import {
  EMPTY_EQUIPMENT_PRICING,
  type EquipmentItem
} from '../../types/equipment';
import {
  type LogisticsMediaItem,
  type LogisticsVehicle,
  type LogisticsVehicleCategory,
  type LogisticsVehicleStatus
} from '../../types/logistics';

/**
 * منشئ المسودات الموحد لإضافة معدة أو وسيلة نقل داخل مجلد الشير المعزول.
 */
export function buildInitialAssetDraft(
  kind: 'equipment' | 'vehicle',
  ownerName: string,
  companyName: string
): EquipmentItem {
  const today = new Date().toISOString().split('T')[0];
  const isVehicle = kind === 'vehicle';
  const newId = isVehicle
    ? `VEH-${Date.now().toString(36).toUpperCase()}`
    : `EQ-${Date.now().toString().slice(-4)}`;

  return {
    id: newId,
    ownerId: 'pending-onboarding',
    ownerName: ownerName || (isVehicle ? 'صاحب وسيلة النقل' : 'صاحب المعدة'),
    ownerCompanyName: companyName || '',
    name: '',
    typeId: '',
    linkedCategoryIds: [],
    classification: '',
    description: '',
    translations: {
      en: {
        name: '',
        description: ''
      }
    },
    media: isVehicle
      ? []
      : [
          {
            id: `eq-med-${Date.now()}`,
            url: '/src/assets/images/zanoza_yacht_hurghada_1794046061468.jpg',
            title: 'الصورة الرئيسية للمعدة',
            type: 'image',
            isCover: true,
            isPublicForClient: true
          }
        ],
    operationalData: {
      serialOrRegistrationNo: '',
      modelYear: String(new Date().getFullYear()),
      capacityOrUnitLabel: isVehicle ? '12 راكب' : '',
      maintenanceStatus: 'ready',
      lastInspectionDate: today,
      internalNotes: ''
    },
    status: 'available',
    ownershipType: 'owned',
    ownershipDetails: `صاحب النشاط: ${ownerName || 'مشترك جديد'}${companyName ? ` — ${companyName}` : ''}`,
    pricing: { ...EMPTY_EQUIPMENT_PRICING },
    selectedPricingProperties: [],
    seasonalDiscounts: [],
    dynamicSpecs: [],
    extraData: [],
    showToClientDefault: true,
    linkedActivityIds: [],
    allowGeneralActivityLinking: false,
    createdAt: today,
    updatedAt: today
  };
}

export function resolveLogisticsCategoryFromDraft(
  draft: EquipmentItem
): LogisticsVehicleCategory {
  const label = (draft.classification || draft.name || '').toLowerCase();
  if (label.includes('أتوبيس') || label.includes('bus') || label.includes('mcv')) {
    return 'tourist_bus';
  }
  if (label.includes('كوستر') || label.includes('ميني باص') || label.includes('coaster')) {
    return 'coaster_minibus';
  }
  if (
    label.includes('فان') ||
    label.includes('هاي إس') ||
    label.includes('hiace') ||
    label.includes('سبرينتر') ||
    label.includes('h1') ||
    label.includes('ستاريا')
  ) {
    return 'hiace_van';
  }
  if (label.includes('دفع رباعي') || label.includes('4x4') || label.includes('سفاري')) {
    return 'suv_4x4';
  }
  if (
    label.includes('لنش') ||
    label.includes('قارب') ||
    label.includes('مركب') ||
    label.includes('يخت') ||
    label.includes('boat')
  ) {
    return 'boat_shuttle';
  }
  return 'limousine_sedan';
}

export interface MapAssetDraftToLogisticsVehicleParams {
  draft: EquipmentItem;
  ownerId: string;
  ownerName: string;
  ownerCompanyName: string;
  country: string;
  city: string;
  zone: string;
  driverName: string;
  driverPhone: string;
  hasAC: boolean;
  hasGPS: boolean;
  fallbackCity?: string;
}

export function mapAssetDraftToLogisticsVehicle({
  draft,
  ownerId,
  ownerName,
  ownerCompanyName,
  country,
  city,
  zone,
  driverName,
  driverPhone,
  hasAC,
  hasGPS,
  fallbackCity = 'الغردقة'
}: MapAssetDraftToLogisticsVehicleParams): LogisticsVehicle {
  const today = new Date().toISOString().split('T')[0];
  const parsedCapacity = Number.parseInt(
    (draft.operationalData.capacityOrUnitLabel || '').replace(/\D+/g, ''),
    10
  );
  const mappedStatus: LogisticsVehicleStatus =
    draft.status === 'in_use' ? 'on_route' : draft.status;
  const mappedMedia: LogisticsMediaItem[] = draft.media
    .filter((m) => m.type === 'image')
    .map((m, idx) => ({
      id: m.id,
      url: m.url,
      name: m.title,
      sizeBytes: m.fileSizeBytes,
      isCover: idx === 0
    }));
  const egpTripPrice =
    draft.pricing?.egyptianB2C?.privateTotalEGP ||
    draft.pricing?.egyptianB2C?.adultEGP ||
    draft.externalFeeTier?.privateEGP ||
    draft.externalFeeTier?.adultEGP ||
    0;
  const eurTripPrice =
    draft.pricing?.foreignerB2C?.privateTotalEUR ||
    draft.pricing?.foreignerB2C?.adultEUR ||
    draft.externalFeeTier?.privateEUR ||
    draft.externalFeeTier?.adultEUR ||
    0;

  return {
    id: draft.id || `VEH-${Date.now().toString(36).toUpperCase()}`,
    ownerId,
    ownerName,
    ownerCompanyName,
    name: draft.name.trim(),
    category: resolveLogisticsCategoryFromDraft(draft),
    manufacturerId: draft.manufacturerId,
    manufacturerName: draft.manufacturerName,
    modelId: draft.modelId,
    modelName: draft.modelName,
    plateOrCode: (draft.operationalData.serialOrRegistrationNo || '').trim(),
    modelYear:
      (draft.operationalData.modelYear || '').trim() ||
      String(new Date().getFullYear()),
    country: country.trim() || 'مصر',
    city: city.trim() || fallbackCity,
    zone: zone.trim() || 'الممشى السياحي',
    passengerCapacity: Math.max(1, Number.isFinite(parsedCapacity) ? parsedCapacity : 12),
    driverName: driverName.trim() || ownerName,
    driverPhone: driverPhone.trim(),
    ownershipType: draft.ownershipType,
    partnerId: draft.partnerId,
    partnerName: draft.partnerName,
    partnerCompanyName: draft.partnerCompanyName,
    personCustody: draft.personCustody,
    pricePerTripEGP: Math.max(0, Number(egpTripPrice) || 0),
    pricePerTripEUR: Math.max(0, Number(eurTripPrice) || 0),
    status: mappedStatus,
    hasAC,
    hasGPS,
    notes: [draft.description.trim(), draft.operationalData.internalNotes?.trim()]
      .filter(Boolean)
      .join(' · '),
    translations: draft.translations,
    media: mappedMedia,
    createdAt: draft.createdAt || today,
    updatedAt: today
  };
}
