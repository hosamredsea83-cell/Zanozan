import type { AssetPersonCustodyMeta } from './personProfile';
import type {
  ActivitySelectedPricingProperty,
  CustomerAudiencePricing,
  DynamicPricingRuleEntry,
  PriceTier,
  SeasonalDiscount
} from './activity';

export type EquipmentSpecFieldType = 'text' | 'number' | 'boolean' | 'single_choice' | 'multi_choice';

export type EquipmentStatus = 'available' | 'in_use' | 'maintenance' | 'inactive';

export type EquipmentOwnershipType = 'owned' | 'rented' | 'partner_shared';

export interface EquipmentSpecFieldDef {
  id: string;
  key: string;
  label: string;
  type: EquipmentSpecFieldType;
  unit?: string;
  options?: string[];
  isRequired: boolean;
  isPublicForClient: boolean;
  defaultValue?: string | number | boolean | string[];
}

export interface EquipmentSpecGroupTemplate {
  id: string;
  title: string;
  fields: EquipmentSpecFieldDef[];
}

export interface EquipmentTypeDefinition {
  id: string;
  key: string;
  name: string;
  category: string;
  description?: string;
  linkedCategoryIds?: string[];
  excludedCategoryIds?: string[];
  specGroups: EquipmentSpecGroupTemplate[];
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentMediaItem {
  id: string;
  url: string;
  title: string;
  type: 'image' | 'video';
  isCover: boolean;
  isPublicForClient: boolean;
  youtubeUrl?: string;
  fileSizeBytes?: number;
}

export interface EquipmentSpecFieldValue {
  fieldId: string;
  key: string;
  label: string;
  type: EquipmentSpecFieldType;
  unit?: string;
  options?: string[];
  value: string | number | boolean | string[];
  isRequired: boolean;
  isPublicForClient: boolean;
  isCustom?: boolean;
}

export interface EquipmentSpecGroupValue {
  groupId: string;
  title: string;
  fields: EquipmentSpecFieldValue[];
}

export interface EquipmentExtraField {
  id: string;
  label: string;
  value: string;
  isPublicForClient: boolean;
}

export interface ExternalEquipmentFeeTier {
  adultEGP: number;
  childEGP: number;
  infantEGP: number;
  privateEGP?: number;
  adultEUR: number;
  childEUR: number;
  infantEUR: number;
  privateEUR?: number;
}

export interface EquipmentItem {
  id: string; // Independent Equipment ID (e.g., EQ-1001)
  ownerId: string;
  ownerName: string;
  ownerCompanyName: string;
  name: string;
  typeId: string; // Links dynamically to EquipmentTypeDefinition.id
  linkedCategoryIds?: string[];
  excludedCategoryIds?: string[];
  classification: string;
  manufacturerId?: string;
  manufacturerName?: string;
  modelId?: string;
  modelName?: string;
  description: string;
  translations?: Record<string, { name?: string; description?: string }> & {
    en?: {
      name: string;
      description: string;
    };
  };
  media: EquipmentMediaItem[];
  operationalData: {
    serialOrRegistrationNo?: string;
    modelYear?: string;
    capacityOrUnitLabel?: string;
    maintenanceStatus: 'ready' | 'needs_check' | 'in_maintenance';
    lastInspectionDate?: string;
    internalNotes?: string; // Strictly internal - never displayed to clients
  };
  status: EquipmentStatus;
  ownershipType: EquipmentOwnershipType;
  ownershipDetails?: string;
  partnerId?: string;
  partnerName?: string;
  partnerCompanyName?: string;
  rentalContractRef?: string;
  personCustody?: AssetPersonCustodyMeta;
  /**
   * رسوم تشغيل المعدة عندما لا يكون مالكها هو نفسه صاحب النشاط
   * (بالغ / طفل / رضيع / مجموعة خاصة — مصري ج.م وأجنبي يورو)
   */
  externalFeeTier?: ExternalEquipmentFeeTier;
  pricing?: CustomerAudiencePricing;
  dynamicPricing?: {
    baseRate: {
      currency: 'EGP' | 'USD' | 'EUR';
      adultPrice: number;
      compareAtPrice?: number;
    };
    activeRules: DynamicPricingRuleEntry[];
    customPropertyPrices?: Record<string, number>;
  };
  selectedPricingProperties?: ActivitySelectedPricingProperty[];
  seasonalDiscounts?: SeasonalDiscount[];
  dynamicSpecs: EquipmentSpecGroupValue[];
  extraData: EquipmentExtraField[];
  showToClientDefault: boolean;
  linkedActivityIds?: string[];
  allowGeneralActivityLinking?: boolean;
  createdAt: string;
  updatedAt: string;
  createdById?: string;
  createdByName?: string;
  createdByCompany?: string;
  createdAtTime?: string;
  updatedById?: string;
  updatedByName?: string;
  updatedByCompany?: string;
  updatedAtTime?: string;
}

export const EMPTY_EXTERNAL_EQUIPMENT_FEE_TIER: ExternalEquipmentFeeTier = {
  adultEGP: 0,
  childEGP: 0,
  infantEGP: 0,
  privateEGP: 0,
  adultEUR: 0,
  childEUR: 0,
  infantEUR: 0,
  privateEUR: 0
};

const EMPTY_EQUIPMENT_PRICE_TIER: PriceTier = {
  adultEGP: 0,
  adultEUR: 0,
  childEGP: 0,
  childEUR: 0,
  infantEGP: 0,
  infantEUR: 0,
  privatePricingType: 'total_group',
  privateTotalEGP: 0,
  privateTotalEUR: 0,
  privateMaxPax: 10
};

export const EMPTY_EQUIPMENT_PRICING: CustomerAudiencePricing = {
  egyptianB2C: { ...EMPTY_EQUIPMENT_PRICE_TIER },
  foreignerB2C: { ...EMPTY_EQUIPMENT_PRICE_TIER },
  egyptianB2B: { ...EMPTY_EQUIPMENT_PRICE_TIER },
  foreignerB2B: { ...EMPTY_EQUIPMENT_PRICE_TIER }
};

/**
 * إذا كان مالك المعدة هو نفسه صاحب النشاط -> تعيد false (صفر مصاريف معدة).
 * أما إذا كانت المعدة مستأجرة أو مملوكة لشريك/مالك آخر غير صاحب النشاط -> تعيد true.
 */
export function isExternalEquipmentForOwner(
  eq: Pick<EquipmentItem, 'ownerId' | 'ownershipType' | 'partnerId' | 'personCustody'>,
  activityOwnerId?: string
): boolean {
  const claimedOwnerId = eq.personCustody?.claimedUserId?.trim();
  if (activityOwnerId && claimedOwnerId && claimedOwnerId === activityOwnerId) {
    return false;
  }
  if (eq.ownershipType === 'owned') {
    if (activityOwnerId && eq.ownerId && eq.ownerId !== activityOwnerId) {
      return true;
    }
    return false;
  }
  return true;
}

export function computeExternalEquipmentFee(params: {
  equipment?: Pick<
    EquipmentItem,
    'ownerId' | 'ownershipType' | 'partnerId' | 'personCustody' | 'externalFeeTier'
  >;
  tierOverride?: ExternalEquipmentFeeTier;
  activityOwnerId?: string;
  audience: 'egyptian' | 'foreigner';
  adultsCount: number;
  childrenCount: number;
  infantsCount: number;
  isPrivate?: boolean;
}): number {
  const {
    equipment,
    tierOverride,
    activityOwnerId,
    audience,
    adultsCount,
    childrenCount,
    infantsCount,
    isPrivate
  } = params;

  if (equipment && !isExternalEquipmentForOwner(equipment, activityOwnerId)) {
    return 0;
  }

  const tier = tierOverride || equipment?.externalFeeTier;
  if (!tier) return 0;

  if (audience === 'egyptian') {
    if (isPrivate && Number(tier.privateEGP || 0) > 0) {
      return Math.max(0, Number(tier.privateEGP || 0));
    }
    return (
      Math.max(0, adultsCount) * Math.max(0, Number(tier.adultEGP || 0)) +
      Math.max(0, childrenCount) * Math.max(0, Number(tier.childEGP || 0)) +
      Math.max(0, infantsCount) * Math.max(0, Number(tier.infantEGP || 0))
    );
  }

  if (isPrivate && Number(tier.privateEUR || 0) > 0) {
    return Math.max(0, Number(tier.privateEUR || 0));
  }
  return (
    Math.max(0, adultsCount) * Math.max(0, Number(tier.adultEUR || 0)) +
    Math.max(0, childrenCount) * Math.max(0, Number(tier.childEUR || 0)) +
    Math.max(0, infantsCount) * Math.max(0, Number(tier.infantEUR || 0))
  );
}

export interface EquipmentCategoryOption {
  id: string;
  label: string;
  icon: string;
  linkedCategoryId?: string;
}

export interface EquipmentPropertyItem {
  id: string;
  groupId?: string;
  category: string;
  key: string;
  label: string;
  type: EquipmentSpecFieldType;
  unit?: string;
  options?: string[];
  isMandatoryDefault: boolean;
  isPublicDefault: boolean;
  description: string;
  linkedCategoryIds?: string[];
  excludedCategoryIds?: string[];
  linkedUnitKindIds?: string[];
  createdAt: string;
  updatedAt: string;
}

