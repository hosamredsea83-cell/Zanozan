import type { EntityAuditTrail } from './audit';

export type MasterGroupScope = 'activity_spec' | 'equipment_library';

export interface SpecGroupRecord extends Partial<EntityAuditTrail> {
  id: string;
  name: string;
  scope: MasterGroupScope;
  description?: string;
  order: number;
  isActive: boolean;
  linkedCategoryIds: string[];
  excludedCategoryIds: string[];
  linkedUnitKindIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export type InclusionKind =
  | 'included'
  | 'excluded'
  | 'highlights'
  | 'important_info'
  | 'what_to_bring'
  | 'not_allowed'
  | 'know_before_go'
  | 'not_suitable_for';

export interface InclusionKindMeta {
  kind: InclusionKind;
  labelAr: string;
  shortLabelAr: string;
  badgePrefix: string;
  idPrefix: string;
}

export const INCLUSION_KIND_OPTIONS: InclusionKindMeta[] = [
  {
    kind: 'included',
    labelAr: '✓ مشمول مجاناً (ما يشمله)',
    shortLabelAr: 'ما يشمله السعر',
    badgePrefix: '✓',
    idPrefix: 'inc'
  },
  {
    kind: 'excluded',
    labelAr: '✕ غير مشمول / برسوم (ما لا يشمله)',
    shortLabelAr: 'ما لا يشمله السعر',
    badgePrefix: '✕',
    idPrefix: 'exc'
  },
  {
    kind: 'highlights',
    labelAr: '★ ما أبرز النقاط',
    shortLabelAr: 'ما أبرز النقاط',
    badgePrefix: '★',
    idPrefix: 'hl'
  },
  {
    kind: 'important_info',
    labelAr: 'ⓘ معلومات مهمة',
    shortLabelAr: 'معلومات مهمة',
    badgePrefix: 'ⓘ',
    idPrefix: 'inf'
  },
  {
    kind: 'what_to_bring',
    labelAr: '🎒 يلزم إحضاره',
    shortLabelAr: 'يلزم إحضاره',
    badgePrefix: '•',
    idPrefix: 'brg'
  },
  {
    kind: 'not_allowed',
    labelAr: '⛔ غير مسموح به',
    shortLabelAr: 'غير مسموح به',
    badgePrefix: '⛔',
    idPrefix: 'nal'
  },
  {
    kind: 'know_before_go',
    labelAr: '💡 أمور يجب معرفتها أولاً',
    shortLabelAr: 'أمور يجب معرفتها أولاً',
    badgePrefix: '💡',
    idPrefix: 'kbg'
  },
  {
    kind: 'not_suitable_for',
    labelAr: '⚠ غير مناسب للفئات التالية',
    shortLabelAr: 'غير مناسب للفئات التالية',
    badgePrefix: '⚠',
    idPrefix: 'nsf'
  }
];

export function getInclusionKindMeta(kind: InclusionKind): InclusionKindMeta {
  return (
    INCLUSION_KIND_OPTIONS.find((opt) => opt.kind === kind) || INCLUSION_KIND_OPTIONS[0]
  );
}

export interface InclusionCatalogItem extends Partial<EntityAuditTrail> {
  id: string;
  kind: InclusionKind;
  label: string;
  isActive: boolean;
  linkedCategoryIds: string[];
  excludedCategoryIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type InheritanceMatchStatus = 'direct' | 'inherited' | 'excluded' | 'none';

export interface InheritanceResolution {
  status: InheritanceMatchStatus;
  sourceCategoryId?: string;
  sourceCategoryName?: string;
}

export type AssetCatalogScope = 'equipment' | 'logistics' | 'both';

export interface EquipmentUnitKindItem extends Partial<EntityAuditTrail> {
  id: string;
  name: string;
  domainScope: AssetCatalogScope;
  defaultCategoryId?: string;
  defaultTypeId?: string;
  linkedCategoryIds?: string[];
  excludedCategoryIds?: string[];
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ManufacturerRecord extends Partial<EntityAuditTrail> {
  id: string;
  name: string;
  applicableTo: AssetCatalogScope;
  linkedUnitKindIds?: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ManufacturerModelRecord extends Partial<EntityAuditTrail> {
  id: string;
  manufacturerId: string;
  name: string;
  applicableTo: AssetCatalogScope;
  unitKindId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CountryRecord extends Partial<EntityAuditTrail> {
  id: string;
  name: string;
  code?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CityRecord extends Partial<EntityAuditTrail> {
  id: string;
  countryId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingPointRecord extends Partial<EntityAuditTrail> {
  id: string;
  countryId: string;
  cityId: string;
  name: string;
  pointType?: 'meeting_point' | 'site' | 'both';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CostCatalogRefScope = 'internal' | 'external';

export type CostCatalogBaseCategory =
  | 'crew'
  | 'fuel'
  | 'other'
  | 'reps'
  | 'transport'
  | 'external_crew';

export interface CostCatalogCategoryOption extends Partial<EntityAuditTrail> {
  id: string;
  scope: CostCatalogRefScope;
  baseCategory: CostCatalogBaseCategory;
  label: string;
  isBuiltIn?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CostCatalogRefItem extends Partial<EntityAuditTrail> {
  id: string;
  scope: CostCatalogRefScope;
  baseCategory: CostCatalogBaseCategory;
  categoryOptionId?: string;
  categoryLabel?: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PartnerCategoryScope =
  | 'service_partner'
  | 'operating_partner'
  | 'platform_subscriber';

export type PartnerOnboardingFieldType = 'text' | 'number' | 'date' | 'select';

export interface PartnerOnboardingFieldDef {
  id: string;
  key: string;
  label: string;
  fieldType: PartnerOnboardingFieldType;
  placeholder?: string;
  options?: string[];
  required: boolean;
}

export interface PartnerOnboardingDocDef {
  id: string;
  masterDocId?: string;
  docType:
    | 'driver_license'
    | 'vehicle_license'
    | 'equipment_permit'
    | 'insurance'
    | 'technical_inspection'
    | 'national_id'
    | 'commercial_register'
    | 'other';
  dedupKey: string;
  label: string;
  description?: string;
  required: boolean;
  requiresExpiryDate?: boolean;
  requiresDocNumber?: boolean;
}

export interface MasterDocumentRefItem extends Partial<EntityAuditTrail> {
  id: string;
  dedupKey: string;
  docType: PartnerOnboardingDocDef['docType'];
  label: string;
  description?: string;
  defaultRequired: boolean;
  requiresDocNumber: boolean;
  requiresExpiryDate: boolean;
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerRoleTypeDefinition extends Partial<EntityAuditTrail> {
  id: string;
  code: string;
  name: string;
  description: string;
  categoryScope: PartnerCategoryScope;
  authRoleKey:
    | 'subscriber_owner'
    | 'trip_coordinator'
    | 'driver'
    | 'equipment_owner'
    | 'tour_guide'
    | 'delegate'
    | 'bazaar_owner';
  personProfileRoles: Array<
    | 'platform_member'
    | 'activity_owner'
    | 'equipment_owner'
    | 'quad_owner'
    | 'driver_vehicle_owner'
    | 'crew_rep'
  >;
  requiresAssetCreation?: 'none' | 'vehicle' | 'equipment';
  order: number;
  isActive: boolean;
  onboardingFields: PartnerOnboardingFieldDef[];
  requiredDocuments: PartnerOnboardingDocDef[];
  createdAt: string;
  updatedAt: string;
}

export interface MergedPartnerFieldRequirement {
  field: PartnerOnboardingFieldDef;
  required: boolean;
  sourceRoleNames: string[];
}

export interface MergedPartnerDocRequirement {
  doc: PartnerOnboardingDocDef;
  required: boolean;
  requiresExpiryDate: boolean;
  requiresDocNumber: boolean;
  sourceRoleNames: string[];
}

export function mergePartnerRoleRequirements(
  selectedRoles: PartnerRoleTypeDefinition[]
): {
  fields: MergedPartnerFieldRequirement[];
  documents: MergedPartnerDocRequirement[];
} {
  const fieldMap = new Map<string, MergedPartnerFieldRequirement>();
  const docMap = new Map<string, MergedPartnerDocRequirement>();

  for (const role of selectedRoles) {
    for (const f of role.onboardingFields || []) {
      const k = (f.key || f.id).trim().toLowerCase();
      if (!k) continue;
      const existing = fieldMap.get(k);
      if (existing) {
        existing.required = existing.required || Boolean(f.required);
        if (!existing.sourceRoleNames.includes(role.name)) {
          existing.sourceRoleNames.push(role.name);
        }
      } else {
        fieldMap.set(k, {
          field: f,
          required: Boolean(f.required),
          sourceRoleNames: [role.name]
        });
      }
    }

    for (const d of role.requiredDocuments || []) {
      const k = (d.dedupKey || d.docType || d.id).trim().toLowerCase();
      if (!k) continue;
      const existing = docMap.get(k);
      if (existing) {
        existing.required = existing.required || Boolean(d.required);
        existing.requiresExpiryDate = existing.requiresExpiryDate || Boolean(d.requiresExpiryDate);
        existing.requiresDocNumber = existing.requiresDocNumber || Boolean(d.requiresDocNumber);
        if (!existing.sourceRoleNames.includes(role.name)) {
          existing.sourceRoleNames.push(role.name);
        }
      } else {
        docMap.set(k, {
          doc: d,
          required: Boolean(d.required),
          requiresExpiryDate: Boolean(d.requiresExpiryDate),
          requiresDocNumber: Boolean(d.requiresDocNumber),
          sourceRoleNames: [role.name]
        });
      }
    }
  }

  return {
    fields: Array.from(fieldMap.values()),
    documents: Array.from(docMap.values())
  };
}

export interface AboutZanozaBenefitItem {
  id: string;
  title: string;
  description: string;
  targetAudience?: string;
  order: number;
  isActive: boolean;
}

export interface AboutZanozaStatItem {
  id: string;
  label: string;
  value: string;
}

export interface AboutZanozaProfile extends Partial<EntityAuditTrail> {
  id: string;
  companyName: string;
  tagline: string;
  welcomeHeadline: string;
  heroSummary: string;
  aboutTitle: string;
  aboutStory: string;
  missionStatement: string;
  benefitsSectionTitle: string;
  benefitsSectionSubtitle: string;
  benefits: AboutZanozaBenefitItem[];
  highlights: AboutZanozaStatItem[];
  contactEmail?: string;
  contactPhone?: string;
  headquarters?: string;
  updatedAt: string;
}


