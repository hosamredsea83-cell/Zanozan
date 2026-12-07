import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppUser,
  SYSTEM_USERS,
  UserRoleKey,
  resolveUserRoleKey
} from '../types/auth';
import {
  DEFAULT_FIXED_ROLE_TEMPLATES,
  FixedRoleGroupId,
  FixedRoleTemplate,
  ManagedUserPermissionRecord,
  SUBSCRIPTION_TYPE_LABELS,
  SubscriptionTypeId,
  UserPermissionsStoreState,
  computeEffectiveNavKeysForRecord,
  deriveDynamicIdsFromFixedTemplate
} from '../types/permissions';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';
import {
  normalizeCustomerLanguage,
  resolveCustomerLanguageForNationality
} from '../utils/i18nJson';
import { isEgyptianNationality } from '../utils/customerEligibility';

const USER_PERMISSIONS_STORAGE_KEY = 'zanoza_user_permissions_v1';
const USER_PERMISSIONS_RESET_MARKER_KEY = 'zanoza_user_permissions_reset_v2';

const AVATAR_COLORS = [
  'bg-cyan-600',
  'bg-emerald-600',
  'bg-amber-600',
  'bg-indigo-600',
  'bg-rose-600'
];

export function mapAuthRoleToFixedGroup(user: AppUser): FixedRoleGroupId {
  const rk = resolveUserRoleKey(user);
  if (rk === 'platform_admin') return 'super_admin';
  if (rk === 'trip_coordinator') return 'trip_coordinator';
  if (rk === 'employee') return 'employee';
  if (rk === 'driver') return 'driver';
  if (rk === 'equipment_owner') return 'equipment_owner';
  if (rk === 'tour_guide') return 'tour_guide';
  if (rk === 'delegate') return 'delegate';
  if (rk === 'bazaar_owner') return 'bazaar_owner';
  if (rk === 'customer') return 'customer';
  return 'subscriber';
}

export function mapFixedGroupToAuthRole(fixedRole: FixedRoleGroupId): UserRoleKey {
  if (fixedRole === 'super_admin' || fixedRole === 'admin') return 'platform_admin';
  if (fixedRole === 'trip_coordinator') return 'trip_coordinator';
  if (fixedRole === 'employee') return 'employee';
  if (fixedRole === 'driver') return 'driver';
  if (fixedRole === 'equipment_owner') return 'equipment_owner';
  if (fixedRole === 'tour_guide') return 'tour_guide';
  if (fixedRole === 'delegate') return 'delegate';
  if (fixedRole === 'bazaar_owner') return 'bazaar_owner';
  if (fixedRole === 'customer') return 'customer';
  return 'subscriber_owner';
}

export function inferSubscriptionFromUser(
  user: AppUser,
  fixedRole: FixedRoleGroupId
): SubscriptionTypeId {
  const tierText = (user.tier || '').trim();
  if (tierText.includes('ذهبية') || tierText.includes('VIP')) return 'gold_vip';
  if (tierText.includes('فضية') || tierText.includes('محترفين')) return 'silver_pro';
  if (tierText.includes('أساطيل') || tierText.includes('شركات')) return 'enterprise_fleet';
  if (tierText.includes('منسق')) return 'coordinator_seat';
  if (tierText.includes('بازار')) return 'bazaar_partner';
  if (tierText.includes('موظف')) return 'employee_seat';
  if (tierText.includes('سائق')) return 'driver_field';
  if (tierText.includes('معدة')) return 'equipment_owner_fleet';
  if (tierText.includes('مرشد') || tierText.includes('مرافق')) return 'guide_field';
  if (tierText.includes('مندوب')) return 'delegate_sales';
  if (tierText.includes('عميل') || tierText.includes('سائح')) return 'customer_free';
  return DEFAULT_FIXED_ROLE_TEMPLATES[fixedRole].defaultSubscription;
}

function buildRecordFromAppUser(
  user: AppUser,
  index: number,
  fixedTemplates: Record<FixedRoleGroupId, FixedRoleTemplate>
): ManagedUserPermissionRecord {
  const fixedRole = mapAuthRoleToFixedGroup(user);
  const tpl = fixedTemplates[fixedRole] || DEFAULT_FIXED_ROLE_TEMPLATES.subscriber;
  return {
    userId: user.id,
    personNumber: `USR-${1001 + index}`,
    personName: user.name,
    phone: user.phone || '+201000000000',
    email: user.email || '',
    companyName: user.companyName || 'منصة SanoSa',
    nationality: user.nationality,
    preferredLanguage:
      fixedRole === 'customer'
        ? normalizeCustomerLanguage(user.preferredLanguage, user.nationality)
        : user.preferredLanguage,
    customerScope: user.customerScope || (fixedRole === 'customer' ? 'platform' : undefined),
    registeredCompanyId: user.registeredCompanyId,
    registeredCompanyName: user.registeredCompanyName,
    parentSubscriberId: user.parentSubscriberId,
    registrationSource: user.registrationSource,
    fixedRole,
    subscriptionType: inferSubscriptionFromUser(user, fixedRole),
    permissionMode: 'fixed_group',
    customViewPermissions: [...tpl.viewPermissions],
    customActionPermissions: [...tpl.actionPermissions],
    dynamicPermissions: deriveDynamicIdsFromFixedTemplate(tpl),
    isActive: true,
    updatedAt: new Date().toISOString()
  };
}

function createInitialState(): UserPermissionsStoreState {
  const fixedTemplates: Record<FixedRoleGroupId, FixedRoleTemplate> = {
    super_admin: { ...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin },
    admin: { ...DEFAULT_FIXED_ROLE_TEMPLATES.admin },
    subscriber: { ...DEFAULT_FIXED_ROLE_TEMPLATES.subscriber },
    trip_coordinator: { ...DEFAULT_FIXED_ROLE_TEMPLATES.trip_coordinator },
    employee: { ...DEFAULT_FIXED_ROLE_TEMPLATES.employee },
    driver: { ...DEFAULT_FIXED_ROLE_TEMPLATES.driver },
    equipment_owner: { ...DEFAULT_FIXED_ROLE_TEMPLATES.equipment_owner },
    tour_guide: { ...DEFAULT_FIXED_ROLE_TEMPLATES.tour_guide },
    delegate: { ...DEFAULT_FIXED_ROLE_TEMPLATES.delegate },
    bazaar_owner: { ...DEFAULT_FIXED_ROLE_TEMPLATES.bazaar_owner },
    customer: { ...DEFAULT_FIXED_ROLE_TEMPLATES.customer }
  };

  const defaultDemoUsers: ManagedUserPermissionRecord[] = [
    ...SYSTEM_USERS.map((u, idx) => buildRecordFromAppUser(u, idx, fixedTemplates)),
    {
      userId: 'user-salma-employee',
      personNumber: 'USR-1004',
      personName: 'سلمى حسام الدين',
      phone: '+201022334455',
      email: 'salma.ops@sanosa.com',
      companyName: 'إدارة الحجوزات والتشغيل',
      fixedRole: 'employee',
      subscriptionType: 'employee_seat',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.employee.viewPermissions],
      customActionPermissions: [...fixedTemplates.employee.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.employee),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-karim-driver',
      personNumber: 'USR-1005',
      personName: 'كريم عبد العزيز',
      phone: '+201144556677',
      email: 'karim.driver@sanosa.com',
      companyName: 'أسطول النقل السياحي',
      fixedRole: 'driver',
      subscriptionType: 'driver_field',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.driver.viewPermissions],
      customActionPermissions: [...fixedTemplates.driver.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.driver),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-nour-customer',
      personNumber: 'USR-1006',
      personName: 'نور الهدى منصور',
      phone: '+201277889900',
      email: 'nour.guest@sanosa.com',
      companyName: 'حساب عميل منصة (جميع الشركات)',
      nationality: 'مصر',
      preferredLanguage: 'ar',
      customerScope: 'platform',
      registrationSource: 'platform_signup',
      fixedRole: 'customer',
      subscriptionType: 'customer_free',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.customer.viewPermissions],
      customActionPermissions: [...fixedTemplates.customer.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.customer),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-max-company-customer',
      personNumber: 'USR-1007',
      personName: 'Max Müller (عميل شركة الشناوي)',
      phone: '+4915177429901',
      email: 'max.muller@sanosa.com',
      companyName: 'الشناوي مارين لليخوت والرحلات البحرية',
      nationality: 'ألمانيا',
      preferredLanguage: 'de',
      customerScope: 'company',
      registeredCompanyId: 'user-ahmed',
      registeredCompanyName: 'الشناوي مارين لليخوت والرحلات البحرية',
      registrationSource: 'company_page',
      fixedRole: 'customer',
      subscriptionType: 'customer_free',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.customer.viewPermissions],
      customActionPermissions: [...fixedTemplates.customer.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.customer),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-hassan-guide',
      personNumber: 'USR-1008',
      personName: 'حسن الشاذلي (مرشد سياحي)',
      phone: '+201033445566',
      email: 'hassan.guide@sanosa.com',
      companyName: 'فريق الإرشاد السياحي المعتمد',
      fixedRole: 'tour_guide',
      subscriptionType: 'guide_field',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.tour_guide.viewPermissions],
      customActionPermissions: [...fixedTemplates.tour_guide.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.tour_guide),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-youssef-delegate',
      personNumber: 'USR-1009',
      personName: 'يوسف المنصور (مندوب مبيعات)',
      phone: '+201066778899',
      email: 'youssef.sales@sanosa.com',
      companyName: 'شبكة مندوبي المبيعات والحجز',
      fixedRole: 'delegate',
      subscriptionType: 'delegate_sales',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.delegate.viewPermissions],
      customActionPermissions: [...fixedTemplates.delegate.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.delegate),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-omar-coordinator',
      personNumber: 'USR-1010',
      personName: 'عمر جمال (منسق الرحلات)',
      phone: '+201088991122',
      email: 'omar.coordinator@sanosa.com',
      companyName: 'الشناوي مارين لليخوت والرحلات البحرية',
      parentSubscriberId: 'user-ahmed',
      fixedRole: 'trip_coordinator',
      subscriptionType: 'coordinator_seat',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.trip_coordinator.viewPermissions],
      customActionPermissions: [...fixedTemplates.trip_coordinator.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.trip_coordinator),
      isActive: true,
      updatedAt: new Date().toISOString()
    },
    {
      userId: 'user-khaled-bazaar',
      personNumber: 'USR-1011',
      personName: 'خالد الشريف (بازار خان الخليج)',
      phone: '+201044332211',
      email: 'khaled.bazaar@sanosa.com',
      companyName: 'بازار خان الخليج السياحي — الغردقة',
      fixedRole: 'bazaar_owner',
      subscriptionType: 'bazaar_partner',
      permissionMode: 'fixed_group',
      customViewPermissions: [...fixedTemplates.bazaar_owner.viewPermissions],
      customActionPermissions: [...fixedTemplates.bazaar_owner.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(fixedTemplates.bazaar_owner),
      isActive: true,
      updatedAt: new Date().toISOString()
    }
  ];

  return {
    fixedTemplates,
    managedUsers: defaultDemoUsers
  };
}

const PROTECTED_SUPER_ADMIN_ID = 'user-ahmed';

function enforceCanonicalSuperAdminRecord(
  u: ManagedUserPermissionRecord,
  fixedTemplates: Record<FixedRoleGroupId, FixedRoleTemplate>
): ManagedUserPermissionRecord {
  if (u.userId !== PROTECTED_SUPER_ADMIN_ID) return u;
  const superTpl = DEFAULT_FIXED_ROLE_TEMPLATES.super_admin;
  const activeSuperTpl = fixedTemplates.super_admin || superTpl;
  const needsRepair =
    u.fixedRole !== 'super_admin' ||
    !u.isActive ||
    u.permissionMode !== 'fixed_group' ||
    !Array.isArray(u.customViewPermissions) ||
    u.customViewPermissions.length < superTpl.viewPermissions.length ||
    !Array.isArray(u.customActionPermissions) ||
    u.customActionPermissions.length < superTpl.actionPermissions.length ||
    Boolean(u.customerScope) ||
    Boolean(u.registeredCompanyId);

  if (!needsRepair) return u;

  return {
    ...u,
    fixedRole: 'super_admin',
    subscriptionType: 'gold_vip',
    permissionMode: 'fixed_group',
    customViewPermissions: [...activeSuperTpl.viewPermissions],
    customActionPermissions: [...activeSuperTpl.actionPermissions],
    dynamicPermissions: deriveDynamicIdsFromFixedTemplate(activeSuperTpl),
    customerScope: undefined,
    registeredCompanyId: undefined,
    registeredCompanyName: undefined,
    registrationSource: undefined,
    isActive: true,
    updatedAt: new Date().toISOString()
  };
}

function normalizeStoreState(raw: unknown): UserPermissionsStoreState {
  const initial = createInitialState();
  if (!raw || typeof raw !== 'object') return initial;
  const candidate = raw as Partial<UserPermissionsStoreState>;

  const fixedTemplates: Record<FixedRoleGroupId, FixedRoleTemplate> = {
    ...initial.fixedTemplates
  };
  if (candidate.fixedTemplates && typeof candidate.fixedTemplates === 'object') {
    (Object.keys(initial.fixedTemplates) as FixedRoleGroupId[]).forEach((roleId) => {
      const incoming = candidate.fixedTemplates?.[roleId];
      if (incoming && typeof incoming === 'object') {
        if (roleId === 'super_admin') {
          fixedTemplates.super_admin = {
            ...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin,
            viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.viewPermissions],
            actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.actionPermissions]
          };
          return;
        }
        const normalizedViews = Array.isArray(incoming.viewPermissions)
          ? [...incoming.viewPermissions]
          : [...initial.fixedTemplates[roleId].viewPermissions];
        if (
          (roleId === 'admin' || roleId === 'subscriber') &&
          !normalizedViews.includes('view_site_settings') &&
          (typeof window === 'undefined' ||
            !window.localStorage.getItem('zanoza_site_settings_perm_migrated_v1'))
        ) {
          normalizedViews.push('view_site_settings');
        }
        fixedTemplates[roleId] = {
          ...initial.fixedTemplates[roleId],
          ...incoming,
          id: roleId,
          viewPermissions: normalizedViews,
          actionPermissions: Array.isArray(incoming.actionPermissions)
            ? incoming.actionPermissions
            : initial.fixedTemplates[roleId].actionPermissions
        };
      }
    });
  }

  const shouldGrantSiteSettingsMigration =
    typeof window !== 'undefined' &&
    !window.localStorage.getItem('zanoza_template_designer_perm_migrated_v1');

  const rawList = Array.isArray(candidate.managedUsers)
    ? candidate.managedUsers.filter((u): u is ManagedUserPermissionRecord =>
        Boolean(u && typeof u === 'object' && typeof u.userId === 'string')
      )
    : initial.managedUsers;

  const baseList = rawList.length > 0 ? rawList : initial.managedUsers;
  const managedUsers = baseList.map((u) => {
    if (u.userId === PROTECTED_SUPER_ADMIN_ID) {
      return enforceCanonicalSuperAdminRecord(u, fixedTemplates);
    }
    if (u.userId === 'user-tarek' && u.fixedRole === 'subscriber') {
      const eqTpl = fixedTemplates.equipment_owner || DEFAULT_FIXED_ROLE_TEMPLATES.equipment_owner;
      return {
        ...u,
        fixedRole: 'equipment_owner' as const,
        customViewPermissions: [...eqTpl.viewPermissions],
        customActionPermissions: [...eqTpl.actionPermissions],
        dynamicPermissions: deriveDynamicIdsFromFixedTemplate(eqTpl)
      };
    }
    if (
      shouldGrantSiteSettingsMigration &&
      (u.fixedRole === 'subscriber' || u.fixedRole === 'admin')
    ) {
      const nextViews = Array.isArray(u.customViewPermissions)
        ? u.customViewPermissions.includes('view_site_settings')
          ? u.customViewPermissions
          : [...u.customViewPermissions, 'view_site_settings']
        : [...fixedTemplates[u.fixedRole].viewPermissions];
      const nextDyn = Array.isArray(u.dynamicPermissions)
        ? Array.from(
            new Set([
              ...u.dynamicPermissions,
              'dyn_site_basic_settings',
              'dyn_gov_themes',
              'dyn_site_template_designer'
            ])
          )
        : deriveDynamicIdsFromFixedTemplate(fixedTemplates[u.fixedRole]);
      return {
        ...u,
        customViewPermissions: nextViews,
        dynamicPermissions: nextDyn
      };
    }
    if (u.userId === 'user-nour-customer' && !u.nationality) {
      return {
        ...u,
        nationality: 'مصر',
        preferredLanguage: normalizeCustomerLanguage(u.preferredLanguage, 'مصر'),
        customerScope: u.customerScope || ('platform' as const),
        registrationSource: u.registrationSource || ('platform_signup' as const)
      };
    }
    if (u.fixedRole === 'customer' && !u.preferredLanguage) {
      return {
        ...u,
        preferredLanguage:
          u.userId === 'user-max-company-customer'
            ? 'de'
            : isEgyptianNationality(u.nationality)
              ? 'ar'
              : 'en'
      };
    }
    return u;
  });

  if (shouldGrantSiteSettingsMigration && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('zanoza_site_settings_perm_migrated_v1', 'done');
      window.localStorage.setItem('zanoza_template_designer_perm_migrated_v1', 'done');
    } catch {
      // ignore storage errors
    }
  }

  ['user-max-company-customer', 'user-karim-driver', 'user-hassan-guide', 'user-youssef-delegate', 'user-omar-coordinator', 'user-khaled-bazaar'].forEach(
    (seedId) => {
      if (!managedUsers.some((u) => u.userId === seedId)) {
        const seedRecord = initial.managedUsers.find((u) => u.userId === seedId);
        if (seedRecord) {
          managedUsers.push(seedRecord);
        }
      }
    }
  );

  return {
    fixedTemplates,
    managedUsers
  };
}

function buildDefaultFixedTemplatesMap(): Record<FixedRoleGroupId, FixedRoleTemplate> {
  return {
    super_admin: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.actionPermissions]
    },
    admin: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.admin,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.admin.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.admin.actionPermissions]
    },
    subscriber: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.subscriber,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.subscriber.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.subscriber.actionPermissions]
    },
    trip_coordinator: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.trip_coordinator,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.trip_coordinator.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.trip_coordinator.actionPermissions]
    },
    employee: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.employee,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.employee.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.employee.actionPermissions]
    },
    driver: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.driver,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.driver.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.driver.actionPermissions]
    },
    equipment_owner: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.equipment_owner,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.equipment_owner.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.equipment_owner.actionPermissions]
    },
    tour_guide: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.tour_guide,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.tour_guide.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.tour_guide.actionPermissions]
    },
    delegate: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.delegate,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.delegate.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.delegate.actionPermissions]
    },
    bazaar_owner: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.bazaar_owner,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.bazaar_owner.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.bazaar_owner.actionPermissions]
    },
    customer: {
      ...DEFAULT_FIXED_ROLE_TEMPLATES.customer,
      viewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.customer.viewPermissions],
      actionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.customer.actionPermissions]
    }
  };
}

function buildResetPermissionsState(
  prev: UserPermissionsStoreState
): UserPermissionsStoreState {
  const fixedTemplates = buildDefaultFixedTemplatesMap();
  const nowIso = new Date().toISOString();
  const sysMap = new Map(SYSTEM_USERS.map((s) => [s.id, s]));
  const managedUsers = prev.managedUsers.map((u) => {
    const sysMatch = sysMap.get(u.userId);
    const canonicalRole: FixedRoleGroupId =
      u.userId === PROTECTED_SUPER_ADMIN_ID
        ? 'super_admin'
        : sysMatch
          ? mapAuthRoleToFixedGroup(sysMatch)
          : u.fixedRole;
    const tpl = fixedTemplates[canonicalRole] || DEFAULT_FIXED_ROLE_TEMPLATES.subscriber;
    const baseReset: ManagedUserPermissionRecord = {
      ...u,
      fixedRole: canonicalRole,
      subscriptionType:
        u.userId === PROTECTED_SUPER_ADMIN_ID ? 'gold_vip' : u.subscriptionType,
      isActive: u.userId === PROTECTED_SUPER_ADMIN_ID ? true : u.isActive,
      permissionMode: 'fixed_group' as const,
      customViewPermissions: [...tpl.viewPermissions],
      customActionPermissions: [...tpl.actionPermissions],
      dynamicPermissions: deriveDynamicIdsFromFixedTemplate(tpl),
      updatedAt: nowIso
    };
    return u.userId === PROTECTED_SUPER_ADMIN_ID
      ? enforceCanonicalSuperAdminRecord(baseReset, fixedTemplates)
      : baseReset;
  });
  return { fixedTemplates, managedUsers };
}

function shouldRunOneTimePermissionsReset(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(USER_PERMISSIONS_RESET_MARKER_KEY) !== 'done';
  } catch {
    return false;
  }
}

function readStoredPermissionsState(): UserPermissionsStoreState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(USER_PERMISSIONS_STORAGE_KEY);
    const normalized = raw ? normalizeStoreState(JSON.parse(raw)) : createInitialState();
    return shouldRunOneTimePermissionsReset()
      ? buildResetPermissionsState(normalized)
      : normalized;
  } catch {
    return createInitialState();
  }
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`;
  }
  return name.trim().slice(0, 2) || 'US';
}

export interface CreateManagedUserInput {
  personNumber: string;
  personName: string;
  phone: string;
  email?: string;
  companyName: string;
  nationality?: string;
  preferredLanguage?: string;
  customerScope?: 'platform' | 'company';
  registeredCompanyId?: string;
  registeredCompanyName?: string;
  addedByUserId?: string;
  registrationSource?: 'platform_signup' | 'company_page' | 'booking_clerk';
  fixedRole: FixedRoleGroupId;
  subscriptionType: SubscriptionTypeId;
  permissionMode: 'fixed_group' | 'dynamic_custom' | 'combined';
}

export function useUserPermissionsStore(
  currentUser: AppUser,
  externalPlatformUsers: AppUser[],
  logAuditEvent?: (input: LogAuditEventInput) => void
) {
  const needsOneTimeResetRef = useRef<boolean>(shouldRunOneTimePermissionsReset());
  const [storeState, setStoreState] = useState<UserPermissionsStoreState>(() =>
    readStoredPermissionsState()
  );
  const hasHydratedRef = useRef(false);

  // Hydrate from server store on mount
  useEffect(() => {
    let active = true;
    fetchDomainStore<UserPermissionsStoreState>('user_permissions')
      .then((srvState) => {
        if (!active) return;
        if (srvState && typeof srvState === 'object') {
          const normalized = normalizeStoreState(srvState);
          setStoreState(
            needsOneTimeResetRef.current
              ? buildResetPermissionsState(normalized)
              : normalized
          );
        }
        if (needsOneTimeResetRef.current) {
          try {
            window.localStorage.setItem(USER_PERMISSIONS_RESET_MARKER_KEY, 'done');
          } catch {
            // ignore storage errors
          }
          needsOneTimeResetRef.current = false;
        }
        hasHydratedRef.current = true;
      })
      .catch(() => {
        if (needsOneTimeResetRef.current) {
          try {
            window.localStorage.setItem(USER_PERMISSIONS_RESET_MARKER_KEY, 'done');
          } catch {
            // ignore storage errors
          }
          needsOneTimeResetRef.current = false;
        }
        hasHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist to localStorage & server store after hydration
  useEffect(() => {
    try {
      window.localStorage.setItem(USER_PERMISSIONS_STORAGE_KEY, JSON.stringify(storeState));
    } catch {
      // ignore storage quota issues
    }
    if (hasHydratedRef.current) {
      void saveDomainStore('user_permissions', storeState);
    }
  }, [storeState]);

  // Synchronize newly registered / external users cleanly without overwriting customized records
  useEffect(() => {
    if (!externalPlatformUsers.length) return;
    setStoreState((prev) => {
      const existingIds = new Set(prev.managedUsers.map((u) => u.userId));
      const missing = externalPlatformUsers.filter((u) => !existingIds.has(u.id));
      if (missing.length === 0) return prev;
      let nextSeq = prev.managedUsers.length;
      const additions = missing.map((u) => {
        nextSeq += 1;
        return buildRecordFromAppUser(u, nextSeq - 1, prev.fixedTemplates);
      });
      return {
        ...prev,
        managedUsers: [...prev.managedUsers, ...additions]
      };
    });
  }, [externalPlatformUsers]);

  const addManagedUser = useCallback(
    (input: CreateManagedUserInput): ManagedUserPermissionRecord => {
      const tpl =
        storeState.fixedTemplates[input.fixedRole] || DEFAULT_FIXED_ROLE_TEMPLATES.subscriber;
      const userId = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const record: ManagedUserPermissionRecord = {
        userId,
        personNumber: input.personNumber.trim() || `USR-${1001 + storeState.managedUsers.length}`,
        personName: input.personName.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || '',
        companyName: input.companyName.trim() || 'حساب مشترك بالمنصة',
        nationality: input.nationality?.trim() || undefined,
        preferredLanguage:
          input.fixedRole === 'customer'
            ? resolveCustomerLanguageForNationality(input.nationality, input.preferredLanguage)
            : input.preferredLanguage,
        customerScope: input.customerScope,
        registeredCompanyId: input.registeredCompanyId,
        registeredCompanyName: input.registeredCompanyName,
        addedByUserId: input.addedByUserId || currentUser.id,
        registrationSource: input.registrationSource,
        fixedRole: input.fixedRole,
        subscriptionType: input.subscriptionType,
        permissionMode: input.permissionMode,
        customViewPermissions: [...tpl.viewPermissions],
        customActionPermissions: [...tpl.actionPermissions],
        dynamicPermissions: deriveDynamicIdsFromFixedTemplate(tpl),
        isActive: true,
        updatedAt: new Date().toISOString()
      };

      setStoreState((prev) => ({
        ...prev,
        managedUsers: [record, ...prev.managedUsers]
      }));

      logAuditEvent?.({
        actor: currentUser,
        action: 'create',
        domain: 'partner',
        entityId: record.userId,
        entityName: record.personName,
        summary: `أضاف ${currentUser.name} مستخدمًا جديدًا «${record.personName}» (${record.personNumber}) بدور ${tpl.label}`
      });

      return record;
    },
    [currentUser, logAuditEvent, storeState.fixedTemplates, storeState.managedUsers.length]
  );

  const updateManagedUser = useCallback(
    (
      userId: string,
      patch: Partial<ManagedUserPermissionRecord>,
      auditSummary?: string
    ) => {
      setStoreState((prev) => {
        const nextUsers = prev.managedUsers.map((u) => {
          if (u.userId !== userId) return u;
          const updated: ManagedUserPermissionRecord = {
            ...u,
            ...patch,
            updatedAt: new Date().toISOString()
          };
          return u.userId === PROTECTED_SUPER_ADMIN_ID
            ? enforceCanonicalSuperAdminRecord(updated, prev.fixedTemplates)
            : updated;
        });
        return {
          ...prev,
          managedUsers: nextUsers
        };
      });

      if (auditSummary) {
        logAuditEvent?.({
          actor: currentUser,
          action: 'update',
          domain: 'partner',
          entityId: userId,
          entityName: patch.personName || userId,
          summary: auditSummary
        });
      }
    },
    [currentUser, logAuditEvent]
  );

  const deleteManagedUser = useCallback(
    (userId: string) => {
      if (userId === 'user-ahmed') return;
      const target = storeState.managedUsers.find((u) => u.userId === userId);
      setStoreState((prev) => ({
        ...prev,
        managedUsers: prev.managedUsers.filter((u) => u.userId !== userId)
      }));
      if (target) {
        logAuditEvent?.({
          actor: currentUser,
          action: 'delete',
          domain: 'partner',
          entityId: userId,
          entityName: target.personName,
          summary: `حذف ${currentUser.name} المستخدم «${target.personName}» (${target.personNumber})`
        });
      }
    },
    [currentUser, logAuditEvent, storeState.managedUsers]
  );

  const updateFixedTemplate = useCallback(
    (roleId: FixedRoleGroupId, patch: Partial<FixedRoleTemplate>) => {
      setStoreState((prev) => {
        const currentTpl = prev.fixedTemplates[roleId] || DEFAULT_FIXED_ROLE_TEMPLATES[roleId];
        const nextTpl: FixedRoleTemplate = {
          ...currentTpl,
          ...patch,
          id: roleId
        };
        return {
          ...prev,
          fixedTemplates: {
            ...prev.fixedTemplates,
            [roleId]: nextTpl
          }
        };
      });
      logAuditEvent?.({
        actor: currentUser,
        action: 'update',
        domain: 'partner',
        entityId: `fixed-role-${roleId}`,
        entityName: DEFAULT_FIXED_ROLE_TEMPLATES[roleId].label,
        summary: `حدّث ${currentUser.name} صلاحيات المجموعة الثابتة «${DEFAULT_FIXED_ROLE_TEMPLATES[roleId].label}»`
      });
    },
    [currentUser, logAuditEvent]
  );

  const applyFixedTemplateToUser = useCallback(
    (userId: string, roleId: FixedRoleGroupId) => {
      const effectiveRoleId: FixedRoleGroupId =
        userId === PROTECTED_SUPER_ADMIN_ID ? 'super_admin' : roleId;
      setStoreState((prev) => {
        const tpl =
          prev.fixedTemplates[effectiveRoleId] || DEFAULT_FIXED_ROLE_TEMPLATES[effectiveRoleId];
        const derivedDynamic = deriveDynamicIdsFromFixedTemplate(tpl);
        return {
          ...prev,
          managedUsers: prev.managedUsers.map((u) =>
            u.userId === userId
              ? {
                  ...u,
                  fixedRole: effectiveRoleId,
                  customViewPermissions: [...tpl.viewPermissions],
                  customActionPermissions: [...tpl.actionPermissions],
                  dynamicPermissions: derivedDynamic,
                  updatedAt: new Date().toISOString()
                }
              : u
          )
        };
      });
      logAuditEvent?.({
        actor: currentUser,
        action: 'update',
        domain: 'partner',
        entityId: userId,
        entityName: DEFAULT_FIXED_ROLE_TEMPLATES[effectiveRoleId].label,
        summary: `طبّق ${currentUser.name} قالب المجموعة الثابتة «${DEFAULT_FIXED_ROLE_TEMPLATES[effectiveRoleId].label}» على المستخدم`
      });
    },
    [currentUser, logAuditEvent]
  );

  const getAllowedNavKeysForUser = useCallback(
    (user?: AppUser): Set<string> | null => {
      if (!user) return null;
      if (user.id === PROTECTED_SUPER_ADMIN_ID) {
        return computeEffectiveNavKeysForRecord(
          {
            userId: PROTECTED_SUPER_ADMIN_ID,
            personNumber: 'USR-1001',
            personName: user.name,
            phone: user.phone,
            companyName: user.companyName,
            fixedRole: 'super_admin',
            subscriptionType: 'gold_vip',
            permissionMode: 'fixed_group',
            customViewPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.viewPermissions],
            customActionPermissions: [...DEFAULT_FIXED_ROLE_TEMPLATES.super_admin.actionPermissions],
            dynamicPermissions: deriveDynamicIdsFromFixedTemplate(
              DEFAULT_FIXED_ROLE_TEMPLATES.super_admin
            ),
            isActive: true,
            updatedAt: ''
          },
          storeState.fixedTemplates
        );
      }
      const record = storeState.managedUsers.find((r) => r.userId === user.id);
      if (!record) return null;
      if (!record.isActive) {
        return new Set<string>(['customer_storefront']);
      }
      return computeEffectiveNavKeysForRecord(record, storeState.fixedTemplates);
    },
    [storeState.fixedTemplates, storeState.managedUsers]
  );

  const managedUsersAsAppUsers = useMemo<AppUser[]>(() => {
    const systemMap = new Map(SYSTEM_USERS.map((u) => [u.id, u]));
    return storeState.managedUsers
      .filter((r) => r.isActive)
      .map((r, idx) => {
        const existingSys = systemMap.get(r.userId);
        const initials = makeInitials(r.personName);
        const tpl =
          storeState.fixedTemplates[r.fixedRole] || DEFAULT_FIXED_ROLE_TEMPLATES[r.fixedRole];
        return {
          id: r.userId,
          name: r.personName,
          email: r.email || existingSys?.email || `${r.personNumber.toLowerCase()}@sanosa.com`,
          companyName: r.companyName || existingSys?.companyName || 'منصة SanoSa',
          phone: r.phone,
          role: tpl.label,
          roleKey: existingSys?.roleKey || mapFixedGroupToAuthRole(r.fixedRole),
          tier: SUBSCRIPTION_TYPE_LABELS[r.subscriptionType] || existingSys?.tier || 'اشتراك قياسي',
          avatarColor: existingSys?.avatarColor || AVATAR_COLORS[idx % AVATAR_COLORS.length],
          initials,
          avatarInitials: initials,
          nationality: r.nationality,
          preferredLanguage:
            r.fixedRole === 'customer'
              ? normalizeCustomerLanguage(r.preferredLanguage, r.nationality)
              : r.preferredLanguage,
          customerScope: r.customerScope,
          registeredCompanyId: r.registeredCompanyId,
          registeredCompanyName: r.registeredCompanyName,
          parentSubscriberId: r.parentSubscriberId,
          registrationSource: r.registrationSource
        };
      });
  }, [storeState.fixedTemplates, storeState.managedUsers]);

  const upsertCompanyCustomerFromClerk = useCallback(
    (input: {
      name: string;
      phone: string;
      nationality: string;
      preferredLanguage?: string;
      companyUser: AppUser;
    }) => {
      const cleanPhone = input.phone.replace(/[^\d]/g, '').trim();
      if (!input.name.trim() || !cleanPhone) return;
      const existing = storeState.managedUsers.find(
        (u) =>
          u.fixedRole === 'customer' &&
          u.phone.replace(/[^\d]/g, '').trim() === cleanPhone &&
          (u.registeredCompanyId === input.companyUser.id ||
            u.addedByUserId === input.companyUser.id)
      );
      const nextPreferredLanguage = resolveCustomerLanguageForNationality(
        input.nationality,
        input.preferredLanguage || existing?.preferredLanguage
      );
      if (existing) {
        updateManagedUser(
          existing.userId,
          {
            personName: input.name.trim(),
            nationality: input.nationality,
            preferredLanguage: nextPreferredLanguage,
            customerScope: 'company',
            registeredCompanyId: input.companyUser.id,
            registeredCompanyName: input.companyUser.companyName,
            addedByUserId: input.companyUser.id,
            registrationSource: 'booking_clerk'
          },
          `حدّث موظف الحجز (${input.companyUser.name}) ملف العميل «${input.name.trim()}» بجنسية ${input.nationality} ولغة ${nextPreferredLanguage.toUpperCase()} (عميل شركة)`
        );
        return;
      }
      addManagedUser({
        personNumber: `CUS-${1001 + storeState.managedUsers.length}`,
        personName: input.name.trim(),
        phone: input.phone.trim(),
        companyName: input.companyUser.companyName || 'حساب عميل شركة',
        nationality: input.nationality,
        preferredLanguage: nextPreferredLanguage,
        customerScope: 'company',
        registeredCompanyId: input.companyUser.id,
        registeredCompanyName: input.companyUser.companyName,
        addedByUserId: input.companyUser.id,
        registrationSource: 'booking_clerk',
        fixedRole: 'customer',
        subscriptionType: 'customer_free',
        permissionMode: 'fixed_group'
      });
    },
    [addManagedUser, storeState.managedUsers, updateManagedUser]
  );

  const savePermissionsChanges = useCallback(
    (payload: {
      templateUpdates?: Partial<Record<FixedRoleGroupId, FixedRoleTemplate>>;
      userUpdates?: Array<{
        userId: string;
        patch: Pick<
          ManagedUserPermissionRecord,
          | 'fixedRole'
          | 'permissionMode'
          | 'customViewPermissions'
          | 'customActionPermissions'
          | 'dynamicPermissions'
        >;
      }>;
    }) => {
      const nowIso = new Date().toISOString();
      const tplEntries = Object.entries(payload.templateUpdates || {}) as Array<
        [FixedRoleGroupId, FixedRoleTemplate]
      >;
      const userUpdatesList = payload.userUpdates || [];
      if (tplEntries.length === 0 && userUpdatesList.length === 0) return;

      const userPatchMap = new Map(userUpdatesList.map((u) => [u.userId, u.patch]));

      setStoreState((prev) => {
        const nextTemplates = { ...prev.fixedTemplates };
        tplEntries.forEach(([roleId, tpl]) => {
          if (roleId === 'super_admin') return;
          nextTemplates[roleId] = {
            ...nextTemplates[roleId],
            ...tpl,
            id: roleId,
            viewPermissions: [...tpl.viewPermissions],
            actionPermissions: [...tpl.actionPermissions]
          };
        });

        const nextUsers = prev.managedUsers.map((u) => {
          const patch = userPatchMap.get(u.userId);
          if (!patch) return u;
          if (u.userId === PROTECTED_SUPER_ADMIN_ID) {
            return enforceCanonicalSuperAdminRecord(u, nextTemplates);
          }
          return {
            ...u,
            fixedRole: patch.fixedRole,
            permissionMode: patch.permissionMode,
            customViewPermissions: [...patch.customViewPermissions],
            customActionPermissions: [...patch.customActionPermissions],
            dynamicPermissions: [...patch.dynamicPermissions],
            updatedAt: nowIso
          };
        });

        return {
          fixedTemplates: nextTemplates,
          managedUsers: nextUsers
        };
      });

      tplEntries.forEach(([roleId]) => {
        logAuditEvent?.({
          actor: currentUser,
          action: 'update',
          domain: 'partner',
          entityId: `fixed-role-${roleId}`,
          entityName: DEFAULT_FIXED_ROLE_TEMPLATES[roleId].label,
          summary: `حفظ ${currentUser.name} تعديلات صلاحيات المجموعة الثابتة «${DEFAULT_FIXED_ROLE_TEMPLATES[roleId].label}»`
        });
      });

      userUpdatesList.forEach(({ userId }) => {
        const target = storeState.managedUsers.find((u) => u.userId === userId);
        logAuditEvent?.({
          actor: currentUser,
          action: 'update',
          domain: 'partner',
          entityId: userId,
          entityName: target?.personName || userId,
          summary: `حفظ ${currentUser.name} صلاحيات المستخدم «${target?.personName || userId}» يدوياً`
        });
      });
    },
    [currentUser, logAuditEvent, storeState.managedUsers]
  );

  const resetAllPermissions = useCallback(() => {
    setStoreState((prev) => buildResetPermissionsState(prev));
    try {
      window.localStorage.setItem(USER_PERMISSIONS_RESET_MARKER_KEY, 'done');
    } catch {
      // ignore storage errors
    }
    logAuditEvent?.({
      actor: currentUser,
      action: 'update',
      domain: 'partner',
      entityId: 'all-user-permissions',
      entityName: 'مصفوفة الصلاحيات الكاملة',
      summary: `نفّذ ${currentUser.name} إعادة ضبط (Reset) شاملة لجميع صلاحيات المستخدمين والقوالب الثابتة للوضع الافتراضي`
    });
  }, [currentUser, logAuditEvent]);

  const resetUserPermissions = useCallback(
    (userId: string) => {
      const target = storeState.managedUsers.find((u) => u.userId === userId);
      setStoreState((prev) => {
        const nowIso = new Date().toISOString();
        return {
          ...prev,
          managedUsers: prev.managedUsers.map((u) => {
            if (u.userId !== userId) return u;
            const tpl = DEFAULT_FIXED_ROLE_TEMPLATES[u.fixedRole];
            return {
              ...u,
              permissionMode: 'fixed_group',
              customViewPermissions: [...tpl.viewPermissions],
              customActionPermissions: [...tpl.actionPermissions],
              dynamicPermissions: deriveDynamicIdsFromFixedTemplate(tpl),
              updatedAt: nowIso
            };
          })
        };
      });
      if (target) {
        logAuditEvent?.({
          actor: currentUser,
          action: 'update',
          domain: 'partner',
          entityId: userId,
          entityName: target.personName,
          summary: `أعاد ${currentUser.name} ضبط صلاحيات «${target.personName}» للوضع الافتراضي`
        });
      }
    },
    [currentUser, logAuditEvent, storeState.managedUsers]
  );

  return {
    fixedTemplates: storeState.fixedTemplates,
    managedUsers: storeState.managedUsers,
    managedUsersAsAppUsers,
    addManagedUser,
    updateManagedUser,
    deleteManagedUser,
    updateFixedTemplate,
    applyFixedTemplateToUser,
    savePermissionsChanges,
    resetAllPermissions,
    resetUserPermissions,
    getAllowedNavKeysForUser,
    upsertCompanyCustomerFromClerk
  };
}
