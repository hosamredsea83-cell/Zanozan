import {
  ABOUT_ZANOZA_STORE_NAME,
  ACTIVITIES_STORE_NAME,
  ACTIVITY_TRANSLATIONS_STORE_NAME,
  BILATERAL_LEDGER_STORE_NAME,
  CATEGORIES_STORE_NAME,
  CITIES_REF_STORE_NAME,
  COST_CATALOG_CATEGORIES_STORE_NAME,
  COST_CATALOG_REF_STORE_NAME,
  COUNTRIES_REF_STORE_NAME,
  CREATION_EDITOR_PRESETS_STORE_NAME,
  CUSTOM_TECHNICAL_SPECS_STORE_NAME,
  DOMAIN_TABLES_STORE_NAME,
  EQUIPMENT_PROPERTIES_STORE_NAME,
  EQUIPMENT_TYPES_STORE_NAME,
  EQUIPMENT_UNIT_KINDS_STORE_NAME,
  EQUIPMENTS_STORE_NAME,
  INCLUSIONS_CATALOG_STORE_NAME,
  MANUFACTURER_MODELS_STORE_NAME,
  MANUFACTURERS_STORE_NAME,
  MASTER_ADDONS_STORE_NAME,
  MASTER_DOCUMENTS_CATALOG_STORE_NAME,
  MEETING_POINTS_REF_STORE_NAME,
  OPERATIONAL_COSTS_STORE_NAME,
  PARTNER_ROLE_TYPES_STORE_NAME,
  PARTNERS_STORE_NAME,
  PERSON_PROFILES_STORE_NAME,
  PRICING_PROPERTIES_STORE_NAME,
  REGISTERED_SUPPLIERS_STORE_NAME,
  SPEC_GROUPS_STORE_NAME,
  SUBSCRIBED_USERS_STORE_NAME,
  SUPPLIER_JOURNALS_STORE_NAME,
  SUPPORT_INQUIRIES_STORE_NAME,
  TRIPS_STORE_NAME,
  UNIFIED_DB_NAME,
  UNIFIED_DB_VERSION,
  USER_FAVORITES_STORE_NAME,
  WAYPOINTS_BANK_STORE_NAME,
  idbReadStoreAll,
  openUnifiedLocalDb
} from './unifiedLocalDb';

export type DatabaseModuleGroup =
  | 'core_catalog'
  | 'master_reference'
  | 'equipment_logistics'
  | 'bookings_operations'
  | 'finance_custody'
  | 'users_partners_security'
  | 'storefront_themes_prefs';

export interface LocalTableSchemaDefinition {
  tableName: string;
  moduleGroup: DatabaseModuleGroup;
  primaryKey: string;
  storageBacking: 'indexeddb_store' | 'indexeddb_domain_table_and_server';
  indexedDbStore: string;
  serverDomainOrRoute: string;
  indexes: string[];
  descriptionAr: string;
}

/**
 * SanoSa Unified Local Database Schema Registry (Ready for 1:1 Migration to PostgreSQL / Cloud SQL / Firestore)
 */
export const UNIFIED_LOCAL_DATABASE_SCHEMA: LocalTableSchemaDefinition[] = [
  // 1. Core Catalog
  {
    tableName: 'activities',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: ACTIVITIES_STORE_NAME,
    serverDomainOrRoute: '/api/activities',
    indexes: ['owner.id', 'owner.companyName'],
    descriptionAr: 'الأنشطة السياحية والتسعير والقنوات ومواعيد الإتاحة'
  },
  {
    tableName: 'trips',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: TRIPS_STORE_NAME,
    serverDomainOrRoute: '/api/trips',
    indexes: ['owner.id', 'owner.companyName'],
    descriptionAr: 'الرحلات السياحية المنظمة وبرامج الانطلاق'
  },
  {
    tableName: 'categories',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: CATEGORIES_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['handle', 'parentId', 'level'],
    descriptionAr: 'شجرة التصنيفات متعددة المستويات للأنشطة والرحلات'
  },
  {
    tableName: 'activity_collections',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/activity_collections',
    indexes: ['ownerId'],
    descriptionAr: 'مجموعات الأنشطة والباقات الترويجية الخاصة بكل مشترك'
  },
  {
    tableName: 'tour_packages',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/tour_packages',
    indexes: ['ownerId'],
    descriptionAr: 'الرحلات المجمّعة (Combo Packages) المربوطة بالأنشطة'
  },
  {
    tableName: 'activity_translations',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: ACTIVITY_TRANSLATIONS_STORE_NAME,
    serverDomainOrRoute: '/api/translations',
    indexes: ['activityId', 'languageCode', 'entityType'],
    descriptionAr: 'ترجمات الأنشطة والرحلات باللغات المعتمدة'
  },
  {
    tableName: 'waypoints_bank',
    moduleGroup: 'core_catalog',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: WAYPOINTS_BANK_STORE_NAME,
    serverDomainOrRoute: '/api/waypoints-bank',
    indexes: ['name', 'savedAt'],
    descriptionAr: 'بنك محطات خط السير والمعالم المحفوظة لإعادة الاستخدام'
  },

  // 2. Master Reference & Editor Dropdown Presets
  {
    tableName: 'master_spec_groups',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: SPEC_GROUPS_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['scope', 'order'],
    descriptionAr: 'مجموعات المواصفات الفنية بالمرجع الموحد'
  },
  {
    tableName: 'inclusions_catalog',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: INCLUSIONS_CATALOG_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['kind'],
    descriptionAr: 'كتالوج المشمول وغير المشمول وقواعد المعرفة والسلامة'
  },
  {
    tableName: 'ref_equipment_unit_kinds',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: EQUIPMENT_UNIT_KINDS_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['scope'],
    descriptionAr: 'أنواع الوحدات والمعدات والمركبات'
  },
  {
    tableName: 'ref_manufacturers',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: MANUFACTURERS_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['applicableTo'],
    descriptionAr: 'الشركات المصنّعة للوحدات والمركبات'
  },
  {
    tableName: 'ref_manufacturer_models',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: MANUFACTURER_MODELS_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['manufacturerId'],
    descriptionAr: 'الموديلات المرتبطة بكل شركة مصنّعة'
  },
  {
    tableName: 'ref_countries',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: COUNTRIES_REF_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['name'],
    descriptionAr: 'مرجع الدول السياحية'
  },
  {
    tableName: 'ref_cities',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: CITIES_REF_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['countryId'],
    descriptionAr: 'مرجع المدن والمحافظات المرتبطة بالدول'
  },
  {
    tableName: 'ref_meeting_points',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: MEETING_POINTS_REF_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['cityId'],
    descriptionAr: 'نقاط الالتقاء والتجمع والمواقع التشغيلية'
  },
  {
    tableName: 'ref_cost_catalog',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: COST_CATALOG_REF_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['scope'],
    descriptionAr: 'مرجع بنود التكاليف التشغيلية والشركاء'
  },
  {
    tableName: 'ref_cost_catalog_categories',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: COST_CATALOG_CATEGORIES_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_reference',
    indexes: ['scope'],
    descriptionAr: 'تصنيفات بنود التكلفة بالمرجع الموحد'
  },
  {
    tableName: 'pricing_properties',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: PRICING_PROPERTIES_STORE_NAME,
    serverDomainOrRoute: '/api/store/pricing_properties',
    indexes: ['category', 'order'],
    descriptionAr: 'خصائص السعر والفئات العمرية المخصصة'
  },
  {
    tableName: 'master_addons',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: MASTER_ADDONS_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_addons',
    indexes: ['category', 'isActive'],
    descriptionAr: 'مكتبة الخدمات والإضافات الاختيارية المدفوعة'
  },
  {
    tableName: 'creation_editor_presets',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: CREATION_EDITOR_PRESETS_STORE_NAME,
    serverDomainOrRoute: '/api/store/creation_editor_presets',
    indexes: ['id'],
    descriptionAr: 'القوائم المخصصة في محرر الإنشاء: الحالات، القنوات، المدد، باقات الأسعار، ومكتبة الوسائط'
  },
  {
    tableName: 'ref_partner_role_types',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: PARTNER_ROLE_TYPES_STORE_NAME,
    serverDomainOrRoute: '/api/store/partner_role_types',
    indexes: ['categoryScope', 'order'],
    descriptionAr: 'شخصيات وأنواع الشركاء وحقول ومستندات التوثيق الديناميكية'
  },
  {
    tableName: 'ref_master_documents',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: MASTER_DOCUMENTS_CATALOG_STORE_NAME,
    serverDomainOrRoute: '/api/store/master_documents_catalog',
    indexes: ['dedupKey', 'order'],
    descriptionAr: 'كتالوج المستندات المطلوبة ديناميكياً لربطها بشخصيات الشركاء والمشتركين'
  },
  {
    tableName: 'ref_about_zanoza',
    moduleGroup: 'master_reference',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: ABOUT_ZANOZA_STORE_NAME,
    serverDomainOrRoute: '/api/store/about_zanoza',
    indexes: ['id'],
    descriptionAr: 'بيانات من نحن ومميزات الشركاء على بوابة SanoSa Partner'
  },

  // 3. Equipment & Logistics
  {
    tableName: 'equipments',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: EQUIPMENTS_STORE_NAME,
    serverDomainOrRoute: '/api/store/equipments',
    indexes: ['ownerId', 'typeId'],
    descriptionAr: 'المعدات واليخوت والبيتش باجي وأسطول التشغيل'
  },
  {
    tableName: 'equipment_types',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: EQUIPMENT_TYPES_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['id'],
    descriptionAr: 'تعريفات أنواع المعدات ومواصفاتها الافتراضية'
  },
  {
    tableName: 'equipment_properties',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: EQUIPMENT_PROPERTIES_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['category', 'key'],
    descriptionAr: 'خصائص ومواصفات المعدات التشغيلية'
  },
  {
    tableName: 'custom_technical_specs',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: CUSTOM_TECHNICAL_SPECS_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['groupTitle', 'order'],
    descriptionAr: 'المواصفات الفنية المخصصة للأنشطة والرحلات'
  },
  {
    tableName: 'logistics_vehicles',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/logistics_vehicles',
    indexes: ['ownerId', 'driverUserId'],
    descriptionAr: 'السيارات ووسائل النقل السياحي والسائقون'
  },
  {
    tableName: 'driver_missions',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/driver_missions',
    indexes: ['driverUserId', 'status'],
    descriptionAr: 'مهام التوصيل والتحرك المسندة للسائقين'
  },
  {
    tableName: 'maintenance_blocks',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/maintenance_blocks',
    indexes: ['resourceId'],
    descriptionAr: 'فترات الصيانة والإيقاف المؤقت للمعدات والمركبات'
  },
  {
    tableName: 'partners',
    moduleGroup: 'equipment_logistics',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: PARTNERS_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['ownerId', 'partnerType'],
    descriptionAr: 'الشركاء التشغيليون والمنفذون'
  },

  // 4. Bookings, Operations & Support
  {
    tableName: 'bookings_activities',
    moduleGroup: 'bookings_operations',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/bookings_activities',
    indexes: ['bookingCode', 'activityId', 'customerPhone'],
    descriptionAr: 'حجوزات الأنشطة وتفاصيل الدفع والمواعيد'
  },
  {
    tableName: 'bookings_trips',
    moduleGroup: 'bookings_operations',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/bookings_trips',
    indexes: ['bookingCode', 'tripId', 'customerPhone'],
    descriptionAr: 'حجوزات الرحلات المنظمة والباقات'
  },
  {
    tableName: 'in_trip_requests',
    moduleGroup: 'bookings_operations',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/in_trip_requests',
    indexes: ['bookingId', 'tripDate'],
    descriptionAr: 'الطلبات والخدمات الإضافية أثناء الرحلة وفواتير نهاية اليوم'
  },
  {
    tableName: 'reviews',
    moduleGroup: 'bookings_operations',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/reviews',
    indexes: ['targetId', 'verifiedBookingCode'],
    descriptionAr: 'تقييمات ومراجعات العملاء الموثقة بعد إتمام النشاط'
  },
  {
    tableName: 'support_inquiries',
    moduleGroup: 'bookings_operations',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: SUPPORT_INQUIRIES_STORE_NAME,
    serverDomainOrRoute: '/api/store/support_inquiries',
    indexes: ['customerId', 'status', 'createdAt'],
    descriptionAr: 'طلبات واستفسارات الدعم الفني المرسلة من العملاء'
  },

  // 5. Finance, Custody & Settlements
  {
    tableName: 'finance_state',
    moduleGroup: 'finance_custody',
    primaryKey: 'domain',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/finance_state',
    indexes: ['domain'],
    descriptionAr: 'المحافظ المالية، إيصالات الكاشير اليدوي، التسويات، وسندات القبض والصرف'
  },
  {
    tableName: 'operational_costs',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: OPERATIONAL_COSTS_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['ownerId', 'entityId'],
    descriptionAr: 'ملفات التكاليف التشغيلية وتوزيع نسب الشركاء'
  },
  {
    tableName: 'trip_cost_records',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/trip_cost_records',
    indexes: ['ownerId', 'tripDate'],
    descriptionAr: 'سجلات التكلفة الفعلية للرحلات المنفذة'
  },
  {
    tableName: 'registered_suppliers',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: REGISTERED_SUPPLIERS_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['platformStatus', 'addedByUserId'],
    descriptionAr: 'سجل الموردين وأصحاب الأنشطة الخارجيين'
  },
  {
    tableName: 'supplier_pricing_journals',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: SUPPLIER_JOURNALS_STORE_NAME,
    serverDomainOrRoute: 'master_reference',
    indexes: ['supplierId', 'entityId'],
    descriptionAr: 'قيود عهدة الموردين وتسعير المالك الخارجي وهامش الربح المباشر'
  },
  {
    tableName: 'bilateral_ledger_entries',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: BILATERAL_LEDGER_STORE_NAME,
    serverDomainOrRoute: '/api/store/bilateral_ledger',
    indexes: ['profileId', 'counterpartyUserId', 'claimedUserId'],
    descriptionAr: 'دفتر الحسابات الثنائي والمستحقات بين الشركاء'
  },
  {
    tableName: 'pricing_settings',
    moduleGroup: 'finance_custody',
    primaryKey: 'domain',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/pricing-settings',
    indexes: ['domain'],
    descriptionAr: 'إعدادات رسوم خدمة المنصة وضرائب القيمة المضافة'
  },
  {
    tableName: 'subscriber_resale_markups',
    moduleGroup: 'finance_custody',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/subscriber_resale_markups',
    indexes: ['subscriberUserId', 'activityId'],
    descriptionAr: 'هوامش الربح وإعادة البيع للمشتركين على أنشطة الغير'
  },

  // 6. Users, Partners & Security
  {
    tableName: 'user_permissions',
    moduleGroup: 'users_partners_security',
    primaryKey: 'domain',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/user_permissions',
    indexes: ['domain'],
    descriptionAr: 'المستخدمون المُدارون، القوالب الثابتة، والصلاحيات الديناميكية'
  },
  {
    tableName: 'platform_subscribed_users',
    moduleGroup: 'users_partners_security',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: SUBSCRIBED_USERS_STORE_NAME,
    serverDomainOrRoute: '/api/auth/status',
    indexes: ['id'],
    descriptionAr: 'حسابات المشتركين المفعّلين والموثقين بالمنصة'
  },
  {
    tableName: 'person_profiles',
    moduleGroup: 'users_partners_security',
    primaryKey: 'id',
    storageBacking: 'indexeddb_store',
    indexedDbStore: PERSON_PROFILES_STORE_NAME,
    serverDomainOrRoute: '/api/store/person_profiles',
    indexes: ['phone', 'addedByUserId', 'subscriptionStatus'],
    descriptionAr: 'سجل الأشخاص والأطراف والشركاء وحالة توثيقهم'
  },
  {
    tableName: 'partner_documents',
    moduleGroup: 'users_partners_security',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/partner_documents',
    indexes: ['ownerUserId', 'docType'],
    descriptionAr: 'مستندات وتراخيص الشركاء والسائقين وأصحاب المعدات'
  },
  {
    tableName: 'partner_request_decisions',
    moduleGroup: 'users_partners_security',
    primaryKey: 'bookingId',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/partner_request_decisions',
    indexes: ['partnerUserId', 'status'],
    descriptionAr: 'قرارات الشركاء على طلبات الحجز والتشغيل المسندة إليهم'
  },
  {
    tableName: 'audit_logs',
    moduleGroup: 'users_partners_security',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/audit_logs',
    indexes: ['actorId', 'domain', 'timestampIso'],
    descriptionAr: 'سجل المراجعة والتدقيق الكامل لكافة حركات النظام'
  },

  // 7. Storefront, Themes & Customer Preferences
  {
    tableName: 'owner_site_settings',
    moduleGroup: 'storefront_themes_prefs',
    primaryKey: 'ownerId',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/owner_site_settings',
    indexes: ['domain'],
    descriptionAr: 'إعدادات الموقع المستقل والدومين والهوية البصرية لكل مشترك'
  },
  {
    tableName: 'owner_themes',
    moduleGroup: 'storefront_themes_prefs',
    primaryKey: 'ownerId',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/owner_themes',
    indexes: ['ownerId'],
    descriptionAr: 'تفضيلات القالب والألوان والخطوط لكل مشترك'
  },
  {
    tableName: 'owner_custom_templates',
    moduleGroup: 'storefront_themes_prefs',
    primaryKey: 'id',
    storageBacking: 'indexeddb_domain_table_and_server',
    indexedDbStore: DOMAIN_TABLES_STORE_NAME,
    serverDomainOrRoute: '/api/store/owner_custom_templates',
    indexes: ['ownerId'],
    descriptionAr: 'القوالب المصممة خصيصاً داخل استوديو التصميم'
  },
  {
    tableName: 'user_favorites',
    moduleGroup: 'storefront_themes_prefs',
    primaryKey: 'userId',
    storageBacking: 'indexeddb_store',
    indexedDbStore: USER_FAVORITES_STORE_NAME,
    serverDomainOrRoute: '/api/store/user_favorites',
    indexes: ['userId'],
    descriptionAr: 'المفضلات والمجلدات المحفوظة للعملاء والمستخدمين'
  }
];

export interface UnifiedDatabaseSnapshot {
  databaseName: string;
  schemaVersion: number;
  exportedAt: string;
  tableCount: number;
  stores: Record<string, unknown[]>;
}

/**
 * Abstract Gateway interface to swap Local IndexedDB/JSON with a real RDBMS/NoSQL DB (PostgreSQL / Cloud SQL / Firestore) in the future.
 */
export interface RealDatabaseMigrationGateway {
  readTable<T>(tableName: string): Promise<T[]>;
  writeTable<T>(tableName: string, records: T[]): Promise<void>;
  exportSnapshot(): Promise<UnifiedDatabaseSnapshot>;
}

export const DATABASE_MODULE_LABELS: Record<DatabaseModuleGroup, string> = {
  core_catalog: 'الأنشطة والرحلات والتصنيفات والترجمة',
  master_reference: 'إدارة المرجع وقوائم المحرر',
  equipment_logistics: 'المعدات والأسطول والسائقين',
  bookings_operations: 'الحجوزات والطلبات والتقييمات والدعم',
  finance_custody: 'الماليات والعهدة والتكاليف والتسعير',
  users_partners_security: 'المستخدمون والشركاء والوثائق وسجل التدقيق',
  storefront_themes_prefs: 'المتجر والقوالب والمفضلة'
};

function sanitizeSqlIdent(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_');
}

export function generateTableSqlDdl(table: LocalTableSchemaDefinition): string {
  const tbl = sanitizeSqlIdent(table.tableName);
  const pkCol = sanitizeSqlIdent(table.primaryKey);
  const extraCols = table.indexes
    .map((idx) => sanitizeSqlIdent(idx))
    .filter((col) => col && col !== pkCol);

  const lines: string[] = [
    `-- ${table.descriptionAr}`,
    `CREATE TABLE IF NOT EXISTS ${tbl} (`,
    `  ${pkCol} TEXT PRIMARY KEY,`,
    ...extraCols.map((col) => `  ${col} TEXT,`),
    `  payload JSONB NOT NULL DEFAULT '{}'::jsonb,`,
    `  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),`,
    `  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `);`
  ];

  for (const col of extraCols) {
    lines.push(`CREATE INDEX IF NOT EXISTS idx_${tbl}_${col} ON ${tbl} (${col});`);
  }
  return lines.join('\n');
}

export function generateSqlSchemaDdl(
  tables: LocalTableSchemaDefinition[] = UNIFIED_LOCAL_DATABASE_SCHEMA
): string {
  const header = [
    `-- ============================================================================`,
    `-- SanoSa Unified Database SQL Schema (PostgreSQL / Cloud SQL Compatible)`,
    `-- Source Local DB: ${UNIFIED_DB_NAME} (v${UNIFIED_DB_VERSION})`,
    `-- Tables Count: ${tables.length}`,
    `-- ============================================================================`,
    ''
  ].join('\n');

  return header + tables.map((t) => generateTableSqlDdl(t)).join('\n\n') + '\n';
}

export async function exportUnifiedDatabaseSnapshot(): Promise<UnifiedDatabaseSnapshot> {
  const db = await openUnifiedLocalDb();
  const storeNames = Array.from(db.objectStoreNames);
  const stores: Record<string, unknown[]> = {};
  for (const name of storeNames) {
    stores[name] = await idbReadStoreAll<unknown>(name);
  }
  return {
    databaseName: UNIFIED_DB_NAME,
    schemaVersion: UNIFIED_DB_VERSION,
    exportedAt: new Date().toISOString(),
    tableCount: UNIFIED_LOCAL_DATABASE_SCHEMA.length,
    stores
  };
}
