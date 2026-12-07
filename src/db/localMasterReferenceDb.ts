import type {
  AboutZanozaProfile,
  CityRecord,
  CostCatalogCategoryOption,
  CostCatalogRefItem,
  CountryRecord,
  EquipmentUnitKindItem,
  InclusionCatalogItem,
  ManufacturerModelRecord,
  ManufacturerRecord,
  MasterDocumentRefItem,
  MeetingPointRecord,
  PartnerRoleTypeDefinition,
  SpecGroupRecord
} from '../types/masterReference';
import {
  ABOUT_ZANOZA_STORE_NAME,
  CITIES_REF_STORE_NAME,
  COST_CATALOG_CATEGORIES_STORE_NAME,
  COST_CATALOG_REF_STORE_NAME,
  COUNTRIES_REF_STORE_NAME,
  EQUIPMENT_UNIT_KINDS_STORE_NAME,
  INCLUSIONS_CATALOG_STORE_NAME,
  MANUFACTURERS_STORE_NAME,
  MANUFACTURER_MODELS_STORE_NAME,
  MASTER_DOCUMENTS_CATALOG_STORE_NAME,
  MEETING_POINTS_REF_STORE_NAME,
  PARTNER_ROLE_TYPES_STORE_NAME,
  SPEC_GROUPS_STORE_NAME,
  ensureOneTimeV6CleanReset,
  openUnifiedLocalDb
} from './unifiedLocalDb';

const LS_SPEC_GROUPS_FALLBACK = 'zanoza_db_master_spec_groups_v6';
const LS_INCLUSIONS_FALLBACK = 'zanoza_db_inclusions_catalog_v6';
const LS_EQ_UNIT_KINDS_FALLBACK = 'zanoza_db_ref_eq_unit_kinds_v11';
const LS_MANUFACTURERS_FALLBACK = 'zanoza_db_ref_manufacturers_v11';
const LS_MFG_MODELS_FALLBACK = 'zanoza_db_ref_mfg_models_v11';
const LS_COUNTRIES_FALLBACK = 'zanoza_db_ref_countries_v11';
const LS_CITIES_FALLBACK = 'zanoza_db_ref_cities_v11';
const LS_MEETING_POINTS_FALLBACK = 'zanoza_db_ref_meeting_points_v11';
const LS_COST_CATALOG_FALLBACK = 'zanoza_db_ref_cost_catalog_v12';
const LS_COST_CATEGORIES_FALLBACK = 'zanoza_db_ref_cost_categories_v13';
const LS_PARTNER_ROLE_TYPES_FALLBACK = 'zanoza_db_ref_partner_role_types_v15';
const LS_MASTER_DOCUMENTS_FALLBACK = 'zanoza_db_ref_master_documents_v18';
const LS_ABOUT_ZANOZA_FALLBACK = 'zanoza_db_ref_about_zanoza_v16';

const SEED_TS = '2026-11-01T08:00:00.000Z';

export function buildInitialSpecGroups(): SpecGroupRecord[] {
  return [
    // 1. Marine & Yachts (cat-marine)
    {
      id: 'grp-marine-voyage',
      name: 'مواصفات الرحلة البحرية واليخت',
      scope: 'activity_spec',
      description: 'مجموعة المواصفات القياسية لرحلات اليخوت الخاصة والمشتركة والقوارب السريعة',
      order: 1,
      isActive: true,
      linkedCategoryIds: ['cat-marine'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-marine-vip-hospitality',
      name: 'ضيافة وتجهيزات اليخت VIP',
      scope: 'activity_spec',
      description: 'تجهيزات ومزايا خاصة برحلات اليخوت الخاصة VIP',
      order: 2,
      isActive: true,
      linkedCategoryIds: ['cat-marine-yacht-vip'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // 2. Diving & Snorkeling (cat-diving)
    {
      id: 'grp-diving-program',
      name: 'معايير برنامج الغوص والسنوركلينج',
      scope: 'activity_spec',
      description: 'العمق المسموح، الاعتماد الدولي، وعدد الغطسات أو وقفات السباحة',
      order: 3,
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-diving-pro-requirements',
      name: 'اشتراطات غوص الأعماق المعتمد',
      scope: 'activity_spec',
      description: 'ضوابط الرخصة الدولية والغوص العميق لحاملي الشهادات المعتمدة فقط',
      order: 4,
      isActive: true,
      linkedCategoryIds: ['cat-diving-pro'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // 3. Desert Safari (cat-safari)
    {
      id: 'grp-safari-route',
      name: 'مسار ومواصفات رحلة السفاري',
      scope: 'activity_spec',
      description: 'مسافة التحرك الصحراوي، التوقيت، ونوع التضاريس',
      order: 5,
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-safari-camp-program',
      name: 'فعاليات المخيم البدوي ورصد النجوم',
      scope: 'activity_spec',
      description: 'برنامج الأمسية البدوية والعشاء التراثي والتليسكوب الفلكي',
      order: 6,
      isActive: true,
      linkedCategoryIds: ['cat-safari-bedouin', 'cat-safari-4x4'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // 4. Leisure, Marine Glass Boat, Watersports & Equestrian/Nile (cat-leisure)
    {
      id: 'grp-leisure-experience',
      name: 'مواصفات الجولة الترفيهية والمائية',
      scope: 'activity_spec',
      description: 'ارتفاع التحليق، مدة التجربة، ومستوى الملاءمة العائلية',
      order: 7,
      isActive: true,
      linkedCategoryIds: ['cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // 5. Cross-category Safety & Guidance
    {
      id: 'grp-safety-guidance',
      name: 'ضوابط السلامة ولغات الإرشاد',
      scope: 'activity_spec',
      description: 'مجموعة قياسية مشتركة لمتطلبات السلامة والعمر الأدنى ولغات المرشدين',
      order: 8,
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Equipment Library Groups (مجموعات خصائص المعدات المركزية)
    {
      id: 'grp-eq-yacht',
      name: 'مواصفات اليخوت والمراكب البحرية',
      scope: 'equipment_library',
      description: 'الخصائص الفنية الثابتة لليخوت والمراكب واللانشات السريعة',
      order: 9,
      isActive: true,
      linkedCategoryIds: ['cat-marine'],
      excludedCategoryIds: [],
      linkedUnitKindIds: ['uk-yacht', 'uk-sea-boat', 'uk-nile-boat', 'uk-launch'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-eq-diving',
      name: 'مواصفات معدات الغوص والسنوركلينج',
      scope: 'equipment_library',
      description: 'خصائص أسطوانات الهواء، منظمات الغوص، وبدل النيوبرين',
      order: 10,
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: [],
      linkedUnitKindIds: ['uk-diving'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-eq-safari',
      name: 'مواصفات مركبات ودراجات السفاري',
      scope: 'equipment_library',
      description: 'سعة المحرك، ناقل الحركة، ونظام الدفع الرباعي',
      order: 11,
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: ['cat-safari-bedouin'],
      linkedUnitKindIds: ['uk-quad-buggy', 'uk-safari-4x4'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'grp-eq-leisure',
      name: 'مواصفات الغواصات والألعاب المائية والفروسية',
      scope: 'equipment_library',
      description: 'خصائص الغواصات الزجاجية ومظلات الباراشوت والفلوكة النيلية',
      order: 12,
      isActive: true,
      linkedCategoryIds: ['cat-leisure'],
      excludedCategoryIds: [],
      linkedUnitKindIds: ['uk-glassboat', 'uk-watersports', 'uk-nile-boat'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export function buildInitialInclusionsCatalog(): InclusionCatalogItem[] {
  return [
    // Included: Marine
    {
      id: 'inc-marine-lunch',
      kind: 'included',
      label: 'بوفيه غداء مفتوح على متن اليخت',
      isActive: true,
      linkedCategoryIds: ['cat-marine'],
      excludedCategoryIds: ['cat-marine-speedboat'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-marine-drinks',
      kind: 'included',
      label: 'مشروبات غازية ومياه معدنية ومشروبات ساخنة طوال الرحلة',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-marine-lifejacket',
      kind: 'included',
      label: 'سترات النجاة المعتمدة ومعدات السلامة البحرية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-marine-vip-fruit',
      kind: 'included',
      label: 'ضيافة ترحيبية وفواكه موسمية ومناشف شاطئية معقمة',
      isActive: true,
      linkedCategoryIds: ['cat-marine-yacht-vip'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-marine-snorkel-mask',
      kind: 'included',
      label: 'ماسك وزعانف سنوركلينج طوال التوقف البحري',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Included: Diving
    {
      id: 'inc-diving-gear',
      kind: 'included',
      label: 'طقم غوص كامل (أسطوانة هواء + منظم + BCD + بدلة نيوبرين + أوزان)',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-diving-instructor',
      kind: 'included',
      label: 'إشراف مدرب غوص دولي معتمد PADI طوال الغطسة',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Included: Safari
    {
      id: 'inc-safari-tea',
      kind: 'included',
      label: 'شاي بدوي أصلي ومياه معدنية باردة في الخيمة البدوية',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-safari-helmet',
      kind: 'included',
      label: 'خوذة حماية معتمدة وتدريب عملي قبل الانطلاق بالمسار',
      isActive: true,
      linkedCategoryIds: ['cat-safari-quad'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-safari-dinner',
      kind: 'included',
      label: 'عشاء شواء بدوي مفتوح وعرض فلكلوري مسائي',
      isActive: true,
      linkedCategoryIds: ['cat-safari-bedouin', 'cat-safari-4x4'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Included: Leisure
    {
      id: 'inc-leisure-transfer',
      kind: 'included',
      label: 'انتقالات ذهاب وعودة من الفندق بسيارة مكيفة',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inc-leisure-trainer',
      kind: 'included',
      label: 'مرافقة مدرب فروسية أو طاقم تشغيل متخصص طوال التجربة',
      isActive: true,
      linkedCategoryIds: ['cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Excluded (غير مشمول)
    {
      id: 'exc-island-fees',
      kind: 'excluded',
      label: 'رسوم دخول المحميات الطبيعية وتصاريح الجزر البحرية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'exc-pro-photos',
      kind: 'excluded',
      label: 'جلسة التصوير الفوتوغرافي أو الفيديو بالدرون والـ GoPro',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'exc-diving-comp',
      kind: 'excluded',
      label: 'تأجير كمبيوتر الغوص الشخصي أو بدلة الغوص الإضافية السميكة',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'exc-safari-scarf',
      kind: 'excluded',
      label: 'الشال الصحراوي والنظارات الواقية من الأتربة (متاحة للشراء)',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'exc-personal-tips',
      kind: 'excluded',
      label: 'الإكراميات والمصروفات الشخصية خارج البرنامج',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'exc-far-hotel-transfer',
      kind: 'excluded',
      label: 'رسوم الانتقالات الإضافية من الفنادق البعيدة (سهل حشيش / الجونة / مكادي)',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Highlights (ما أبرز النقاط)
    {
      id: 'hl-marine-islands',
      kind: 'highlights',
      label: 'الإبحار إلى أجمل الجزر البحرية والشعاب المرجانية الصافية',
      isActive: true,
      linkedCategoryIds: ['cat-marine'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'hl-marine-snorkeling-stops',
      kind: 'highlights',
      label: 'وقفتان للسباحة والسنوركلينج وسط الأسماك الملونة والشعاب',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'hl-diving-padi-pro',
      kind: 'highlights',
      label: 'مرافقة غواصين محترفين معتمدين دولياً بمجموعات صغيرة',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'hl-safari-sunset-dunes',
      kind: 'highlights',
      label: 'قيادة حماسية عبر الكثبان الرملية والوديان الصحراوية وقت الغروب',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'hl-safari-bedouin-night',
      kind: 'highlights',
      label: 'زيارة القرية البدوية والاستمتاع بالعرض التراثي ورصد النجوم',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'hl-leisure-panoramic',
      kind: 'highlights',
      label: 'مشاهد بانورامية فريدة مناسبة للعائلات والأزواج والتقاط الصور',
      isActive: true,
      linkedCategoryIds: ['cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Important Info (معلومات مهمة)
    {
      id: 'inf-all-passport',
      kind: 'important_info',
      label: 'يرجى إحضار صورة من جواز السفر أو البطاقة الشخصية للتصاريح الأمنية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inf-marine-timing',
      kind: 'important_info',
      label: 'يرجى التواجد قبل موعد الإبحار بـ 20 دقيقة لإنهاء إجراءات الميناء',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'inf-safari-pickup-confirm',
      kind: 'important_info',
      label: 'يتم تأكيد موعد التحرك الدقيق من الفندق عبر واتساب قبل الرحلة بليلة',
      isActive: true,
      linkedCategoryIds: ['cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // What to Bring (يلزم إحضاره)
    {
      id: 'brg-marine-towel-sun',
      kind: 'what_to_bring',
      label: 'ملابس سباحة، منشفة شاطئية، نظارة شمسية، وواقي شمس',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'brg-diving-cert',
      kind: 'what_to_bring',
      label: 'بطاقة رخصة الغوص المعتمدة (لحاملي شهادات الغوص)',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'brg-safari-clothes',
      kind: 'what_to_bring',
      label: 'حذاء رياضي مغلق، ملابس مريحة، وشال أو نظارة واقية من الغبار',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'brg-all-cash',
      kind: 'what_to_bring',
      label: 'مبلغ نقدي بسيط للإضافات الاختيارية أو الإكراميات',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Not Allowed (غير مسموح به)
    {
      id: 'nal-all-drone',
      kind: 'not_allowed',
      label: 'اصطحاب طائرات التصوير (الدرون) بدون تصريح مسبق',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nal-marine-coral-touch',
      kind: 'not_allowed',
      label: 'لمس أو جمع الشعاب المرجانية أو الكائنات البحرية داخل المحمية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nal-safari-alcohol-race',
      kind: 'not_allowed',
      label: 'القيادة المتهورة أو الخروج عن المسار المحدد أو التجاوز أثناء السير في القافلة',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nal-all-luggage',
      kind: 'not_allowed',
      label: 'الحقائب الكبيرة أو الأمتعة غير الضرورية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Know Before You Go (أمور يجب معرفتها أولاً)
    {
      id: 'kbg-marine-weather',
      kind: 'know_before_go',
      label: 'تخضع الرحلة البحرية لحالة الطقس والرياح وقد يتغير مسار الجزر لضمان السلامة',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'kbg-diving-flight',
      kind: 'know_before_go',
      label: 'يمنع السفر بالطائرة خلال 18 إلى 24 ساعة بعد الغوص بالأعماق',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'kbg-safari-quad-age',
      kind: 'know_before_go',
      label: 'قيادة البيتش باجي متاحة لمن هم فوق 16 عاماً فقط (والأصغر كمرافقين)',
      isActive: true,
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'kbg-all-duration',
      kind: 'know_before_go',
      label: 'مواعيد العودة تقريبية وقد تتأثر بحركة المرور أو الظروف الجوية',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },

    // Not Suitable For (غير مناسب للفئات التالية)
    {
      id: 'nsf-all-pregnant',
      kind: 'not_suitable_for',
      label: 'السيدات الحوامل',
      isActive: true,
      linkedCategoryIds: ['cat-diving', 'cat-safari', 'cat-marine-speedboat'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nsf-all-back-heart',
      kind: 'not_suitable_for',
      label: 'الأشخاص الذين يعانون من آلام الظهر الشديدة أو أمراض القلب والضغط غير المستقرة',
      isActive: true,
      linkedCategoryIds: ['cat-diving', 'cat-safari', 'cat-marine-speedboat'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nsf-diving-under-age',
      kind: 'not_suitable_for',
      label: 'الأطفال دون 10 سنوات (في برامج الغوص بالأعماق)',
      isActive: true,
      linkedCategoryIds: ['cat-diving'],
      excludedCategoryIds: ['cat-diving-snorkel'],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'nsf-wheelchair',
      kind: 'not_suitable_for',
      label: 'مستخدمو الكراسي المتحركة (بسبب طبيعة الصعود للمركب أو المسار الرملي)',
      isActive: true,
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari'],
      excludedCategoryIds: [],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

async function readStoreAll<T>(storeName: string, lsFallbackKey: string): Promise<T[]> {
  try {
    const db = await openUnifiedLocalDb();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
    });
  } catch {
    try {
      const raw = window.localStorage.getItem(lsFallbackKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as T[]) : [];
      }
    } catch {
      // ignore
    }
    return [];
  }
}

async function replaceStoreAll<T>(
  storeName: string,
  items: T[],
  lsFallbackKey: string
): Promise<void> {
  try {
    const db = await openUnifiedLocalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error(`Failed writing ${storeName}`));
    });
  } catch {
    try {
      window.localStorage.setItem(lsFallbackKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  }
}

const LS_REF_SPECGROUP_UNITKINDS_V3 = 'zanoza_ref_specgroup_unitkinds_v3';

export async function loadSpecGroupsFromDb(): Promise<SpecGroupRecord[]> {
  const wiped = ensureOneTimeV6CleanReset();
  const existing = wiped
    ? []
    : await readStoreAll<SpecGroupRecord>(SPEC_GROUPS_STORE_NAME, LS_SPEC_GROUPS_FALLBACK);

  if (existing.length > 0) {
    let migrated = false;
    try {
      migrated = window.localStorage.getItem(LS_REF_SPECGROUP_UNITKINDS_V3) === '1';
    } catch {
      migrated = false;
    }
    const seedMap = new Map(buildInitialSpecGroups().map((s) => [s.id, s]));
    const needsBackfill =
      !migrated ||
      existing.some(
        (g) => g.scope === 'equipment_library' && seedMap.get(g.id)?.linkedUnitKindIds && g.linkedUnitKindIds === undefined
      );
    if (needsBackfill) {
      try {
        window.localStorage.setItem(LS_REF_SPECGROUP_UNITKINDS_V3, '1');
      } catch {
        // ignore
      }
      const upgraded = existing.map((g) => {
        const seed = seedMap.get(g.id);
        if (!seed || g.linkedUnitKindIds !== undefined) return g;
        return {
          ...g,
          linkedUnitKindIds: seed.linkedUnitKindIds ?? []
        };
      });
      await replaceStoreAll(SPEC_GROUPS_STORE_NAME, upgraded, LS_SPEC_GROUPS_FALLBACK);
      return [...upgraded].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return [...existing].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  const seeded = buildInitialSpecGroups();
  await replaceStoreAll(SPEC_GROUPS_STORE_NAME, seeded, LS_SPEC_GROUPS_FALLBACK);
  return seeded;
}

export async function saveSpecGroupsToDb(items: SpecGroupRecord[]): Promise<void> {
  await replaceStoreAll(SPEC_GROUPS_STORE_NAME, items, LS_SPEC_GROUPS_FALLBACK);
}

export async function resetAndReseedSpecGroupsDb(): Promise<SpecGroupRecord[]> {
  const seeded = buildInitialSpecGroups();
  await replaceStoreAll(SPEC_GROUPS_STORE_NAME, seeded, LS_SPEC_GROUPS_FALLBACK);
  return seeded;
}

const LS_REF_EXTENDED_GUIDELINES_V1 = 'zanoza_ref_extended_guidelines_v1';

export async function loadInclusionsCatalogFromDb(): Promise<InclusionCatalogItem[]> {
  const wiped = ensureOneTimeV6CleanReset();
  const existing = wiped
    ? []
    : await readStoreAll<InclusionCatalogItem>(
        INCLUSIONS_CATALOG_STORE_NAME,
        LS_INCLUSIONS_FALLBACK
      );

  if (existing.length > 0) {
    let migrated = false;
    try {
      migrated = window.localStorage.getItem(LS_REF_EXTENDED_GUIDELINES_V1) === '1';
    } catch {
      migrated = false;
    }
    const existingIds = new Set(existing.map((item) => item.id));
    const missingSeedItems = buildInitialInclusionsCatalog().filter(
      (seedItem) => seedItem.kind !== 'included' && seedItem.kind !== 'excluded' && !existingIds.has(seedItem.id)
    );
    if (!migrated && missingSeedItems.length > 0) {
      try {
        window.localStorage.setItem(LS_REF_EXTENDED_GUIDELINES_V1, '1');
      } catch {
        // ignore
      }
      const upgraded = [...existing, ...missingSeedItems];
      await replaceStoreAll(INCLUSIONS_CATALOG_STORE_NAME, upgraded, LS_INCLUSIONS_FALLBACK);
      return upgraded;
    }
    if (!migrated) {
      try {
        window.localStorage.setItem(LS_REF_EXTENDED_GUIDELINES_V1, '1');
      } catch {
        // ignore
      }
    }
    return existing;
  }

  const seeded = buildInitialInclusionsCatalog();
  await replaceStoreAll(INCLUSIONS_CATALOG_STORE_NAME, seeded, LS_INCLUSIONS_FALLBACK);
  return seeded;
}

export async function saveInclusionsCatalogToDb(items: InclusionCatalogItem[]): Promise<void> {
  await replaceStoreAll(INCLUSIONS_CATALOG_STORE_NAME, items, LS_INCLUSIONS_FALLBACK);
}

export async function resetAndReseedInclusionsCatalogDb(): Promise<InclusionCatalogItem[]> {
  const seeded = buildInitialInclusionsCatalog();
  await replaceStoreAll(INCLUSIONS_CATALOG_STORE_NAME, seeded, LS_INCLUSIONS_FALLBACK);
  return seeded;
}

// ============================================================================
// Equipment Unit Kinds, Manufacturers, Models & Geographic References
// ============================================================================

export function buildInitialEquipmentUnitKinds(): EquipmentUnitKindItem[] {
  return [
    // ==================== Equipment Domain Unit Kinds ====================
    {
      id: 'uk-yacht',
      name: 'يخت',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-marine-yacht-vip',
      defaultTypeId: 'eqt-yacht',
      linkedCategoryIds: ['cat-marine'],
      excludedCategoryIds: [],
      description: 'يخت سياحي خاص أو مشترك',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-nile-boat',
      name: 'مركب نيلي',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-leisure-equestrian-nile',
      defaultTypeId: 'eqt-leisure_gear',
      linkedCategoryIds: ['cat-leisure-equestrian-nile'],
      excludedCategoryIds: [],
      description: 'مركب نيلي أو دهبية / فلوكة نيلية',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-sea-boat',
      name: 'مركب',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-marine-yacht-shared',
      defaultTypeId: 'eqt-yacht',
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      description: 'مركب بحري للرحلات اليومية والجزر',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-launch',
      name: 'لانش',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-marine-speedboat',
      defaultTypeId: 'eqt-yacht',
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      description: 'لانش سريع / سبيد بوت بحري',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-quad-buggy',
      name: 'باتش باجي',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-safari-quad',
      defaultTypeId: 'eqt-safari_vehicle',
      linkedCategoryIds: ['cat-safari-quad'],
      excludedCategoryIds: [],
      description: 'دراجة صحراوية / كواد سفاري رباعي',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-safari-4x4',
      name: 'سيارة سفاري 4x4',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-safari-4x4',
      defaultTypeId: 'eqt-safari_vehicle',
      linkedCategoryIds: ['cat-safari-4x4', 'cat-safari-bedouin'],
      excludedCategoryIds: [],
      description: 'سيارة دفع رباعي مجهزة للسفاري الصحراوي',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-glassboat',
      name: 'غواصة / مركب زجاجي',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-leisure-glassboat',
      defaultTypeId: 'eqt-leisure_gear',
      linkedCategoryIds: ['cat-leisure-glassboat'],
      excludedCategoryIds: [],
      description: 'غواصة سياحية أو قارب قاع زجاجي',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-diving',
      name: 'معدات غوص وسنوركلينج',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-diving-pro',
      defaultTypeId: 'eqt-diving_gear',
      linkedCategoryIds: ['cat-diving', 'cat-marine'],
      excludedCategoryIds: [],
      description: 'أسطوانات ومنظمات وبدل غوص وسنوركلينج',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-watersports',
      name: 'ألعاب مائية / باراشوت',
      domainScope: 'equipment',
      defaultCategoryId: 'cat-leisure-watersports',
      defaultTypeId: 'eqt-leisure_gear',
      linkedCategoryIds: ['cat-leisure-watersports'],
      excludedCategoryIds: [],
      description: 'باراسيلينج، جيت سكي، وبنانا بوت',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    // ==================== Logistics (Transport) Domain Unit Kinds ====================
    {
      id: 'uk-car',
      name: 'سيارة سيدان / ليموزين',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      description: 'سيارة سياحية خاصة أو ليموزين VIP للانتقالات',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-hiace-van',
      name: 'فان سياحي / هاي إس',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-safari', 'cat-leisure'],
      excludedCategoryIds: [],
      description: 'ميكروباص سياحي أو فان عائلي حتى 14 راكب',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-coaster-bus',
      name: 'ميني باص كوستر',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-marine', 'cat-diving', 'cat-leisure'],
      excludedCategoryIds: [],
      description: 'حافلة سياحية متوسطة حتى 26 راكب',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-tourist-bus',
      name: 'أتوبيس سياحي كبير',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-marine', 'cat-leisure'],
      excludedCategoryIds: [],
      description: 'أتوبيس رحلات وتفويج 45–50 راكب',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-logistics-4x4',
      name: 'سيارة دفع رباعي 4x4 (نقل)',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-safari'],
      excludedCategoryIds: [],
      description: 'مركبة نقل لوجستية للصحراء والطرق الوعرة',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'uk-shuttle-boat',
      name: 'قارب / لنش توصيل بحري',
      domainScope: 'logistics',
      linkedCategoryIds: ['cat-marine', 'cat-diving'],
      excludedCategoryIds: [],
      description: 'قارب نقل وتوصيل لوجستي للجزر والمارينا',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export function buildInitialManufacturers(): ManufacturerRecord[] {
  return [
    // Transport & Safari vehicles
    {
      id: 'mfg-nissan',
      name: 'نيسان (Nissan)',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-car', 'uk-hiace-van', 'uk-logistics-4x4', 'uk-safari-4x4'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-toyota',
      name: 'تويوتا (Toyota)',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-car', 'uk-hiace-van', 'uk-coaster-bus', 'uk-logistics-4x4', 'uk-safari-4x4'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-mercedes',
      name: 'مرسيدس بنز (Mercedes-Benz)',
      applicableTo: 'logistics',
      linkedUnitKindIds: ['uk-car', 'uk-hiace-van', 'uk-tourist-bus'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-hyundai',
      name: 'هيونداي (Hyundai)',
      applicableTo: 'logistics',
      linkedUnitKindIds: ['uk-car', 'uk-hiace-van'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-mitsubishi',
      name: 'ميتسوبيشي (Mitsubishi)',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-car', 'uk-logistics-4x4', 'uk-safari-4x4'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    // Quad buggies & watersports
    {
      id: 'mfg-polaris',
      name: 'بولاريس (Polaris)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-quad-buggy'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-canam',
      name: 'كان-آم (Can-Am)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-quad-buggy'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-yamaha',
      name: 'ياماها (Yamaha)',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-quad-buggy', 'uk-watersports', 'uk-launch', 'uk-shuttle-boat'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-honda',
      name: 'هوندا (Honda)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-quad-buggy', 'uk-launch'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    // Yachts & boats
    {
      id: 'mfg-azimut',
      name: 'أزيموت (Azimut Yachts)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-yacht'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-sunseeker',
      name: 'صن سيكر (Sunseeker)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-yacht'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-searay',
      name: 'سي راي (Sea Ray)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-launch', 'uk-yacht'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-zodiac',
      name: 'زودياك (Zodiac)',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-launch', 'uk-sea-boat', 'uk-shuttle-boat'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-nileyard',
      name: 'ترسانة النيل والبحر الأحمر',
      applicableTo: 'both',
      linkedUnitKindIds: ['uk-nile-boat', 'uk-sea-boat', 'uk-launch', 'uk-glassboat', 'uk-shuttle-boat'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    // Diving
    {
      id: 'mfg-mares',
      name: 'ماريس (Mares)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-diving'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mfg-scubapro',
      name: 'سكوبا برو (Scubapro)',
      applicableTo: 'equipment',
      linkedUnitKindIds: ['uk-diving'],
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export function buildInitialManufacturerModels(): ManufacturerModelRecord[] {
  return [
    // Nissan
    { id: 'mdl-nissan-sunny', manufacturerId: 'mfg-nissan', name: 'صني (Sunny)', applicableTo: 'logistics', unitKindId: 'uk-car', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-nissan-sentra', manufacturerId: 'mfg-nissan', name: 'سنترا (Sentra)', applicableTo: 'logistics', unitKindId: 'uk-car', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-nissan-urvan', manufacturerId: 'mfg-nissan', name: 'أورفان سياحي (Urvan)', applicableTo: 'logistics', unitKindId: 'uk-hiace-van', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-nissan-patrol', manufacturerId: 'mfg-nissan', name: 'باترول 4x4 (Patrol)', applicableTo: 'both', unitKindId: 'uk-safari-4x4', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Toyota
    { id: 'mdl-toyota-hiace', manufacturerId: 'mfg-toyota', name: 'هاي إس (HiAce)', applicableTo: 'logistics', unitKindId: 'uk-hiace-van', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-toyota-coaster', manufacturerId: 'mfg-toyota', name: 'كوستر (Coaster)', applicableTo: 'logistics', unitKindId: 'uk-coaster-bus', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-toyota-landcruiser', manufacturerId: 'mfg-toyota', name: 'لاند كروزر (Land Cruiser)', applicableTo: 'both', unitKindId: 'uk-safari-4x4', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-toyota-corolla', manufacturerId: 'mfg-toyota', name: 'كورولا (Corolla)', applicableTo: 'logistics', unitKindId: 'uk-car', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Mercedes
    { id: 'mdl-mb-sprinter', manufacturerId: 'mfg-mercedes', name: 'سبرينتر (Sprinter)', applicableTo: 'logistics', unitKindId: 'uk-hiace-van', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-mb-vito', manufacturerId: 'mfg-mercedes', name: 'فيتو VIP (Vito)', applicableTo: 'logistics', unitKindId: 'uk-car', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-mb-mcv600', manufacturerId: 'mfg-mercedes', name: 'أتوبيس سياحي MCV 600', applicableTo: 'logistics', unitKindId: 'uk-tourist-bus', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Hyundai
    { id: 'mdl-hyundai-h1', manufacturerId: 'mfg-hyundai', name: 'إتش وان (H1)', applicableTo: 'logistics', unitKindId: 'uk-hiace-van', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-hyundai-staria', manufacturerId: 'mfg-hyundai', name: 'ستاريا (Staria)', applicableTo: 'logistics', unitKindId: 'uk-hiace-van', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-hyundai-elantra', manufacturerId: 'mfg-hyundai', name: 'إلنترا (Elantra)', applicableTo: 'logistics', unitKindId: 'uk-car', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Mitsubishi
    { id: 'mdl-mitsu-pajero', manufacturerId: 'mfg-mitsubishi', name: 'باجيرو (Pajero 4x4)', applicableTo: 'both', unitKindId: 'uk-safari-4x4', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Polaris
    { id: 'mdl-pol-sportsman450', manufacturerId: 'mfg-polaris', name: 'سبورتسمان 450 (Sportsman)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-pol-rzr1000', manufacturerId: 'mfg-polaris', name: 'RZR 1000 XP', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-pol-trailboss', manufacturerId: 'mfg-polaris', name: 'تريل بوس 330 (Trail Boss)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Can-Am
    { id: 'mdl-canam-outlander', manufacturerId: 'mfg-canam', name: 'أوتلاندر 500 (Outlander)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-canam-maverick', manufacturerId: 'mfg-canam', name: 'مافريك X3 (Maverick)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Yamaha
    { id: 'mdl-yam-grizzly', manufacturerId: 'mfg-yamaha', name: 'غريزلي 700 (Grizzly)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-yam-waverunner', manufacturerId: 'mfg-yamaha', name: 'ويف رانر VX (Jet Ski)', applicableTo: 'equipment', unitKindId: 'uk-watersports', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Honda
    { id: 'mdl-honda-foreman', manufacturerId: 'mfg-honda', name: 'فورمان 500 (Foreman)', applicableTo: 'equipment', unitKindId: 'uk-quad-buggy', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Azimut
    { id: 'mdl-azi-fly60', manufacturerId: 'mfg-azimut', name: 'Fly 60', applicableTo: 'equipment', unitKindId: 'uk-yacht', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-azi-s6', manufacturerId: 'mfg-azimut', name: 'S6 Sport', applicableTo: 'equipment', unitKindId: 'uk-yacht', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Sunseeker
    { id: 'mdl-sun-manhattan55', manufacturerId: 'mfg-sunseeker', name: 'Manhattan 55', applicableTo: 'equipment', unitKindId: 'uk-yacht', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Sea Ray
    { id: 'mdl-searay-320', manufacturerId: 'mfg-searay', name: 'Sundancer 320', applicableTo: 'equipment', unitKindId: 'uk-launch', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Zodiac
    { id: 'mdl-zodiac-pro750', manufacturerId: 'mfg-zodiac', name: 'Pro 750 Speedboat', applicableTo: 'both', unitKindId: 'uk-launch', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Nile Shipyard
    { id: 'mdl-nile-dahabiya', manufacturerId: 'mfg-nileyard', name: 'مركب نيلي دورين (كلاسيك)', applicableTo: 'equipment', unitKindId: 'uk-nile-boat', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-nile-felucca', manufacturerId: 'mfg-nileyard', name: 'فلوكة نيلية شراعية 12 راكب', applicableTo: 'equipment', unitKindId: 'uk-nile-boat', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-redsea-launch9', manufacturerId: 'mfg-nileyard', name: 'لانش فيبر جلاس 9 متر', applicableTo: 'both', unitKindId: 'uk-launch', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Diving
    { id: 'mdl-mares-rover', manufacturerId: 'mfg-mares', name: 'طقم غوص كامل Rover', applicableTo: 'equipment', unitKindId: 'uk-diving', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mdl-scubapro-mk25', manufacturerId: 'mfg-scubapro', name: 'منظم MK25 EVO', applicableTo: 'equipment', unitKindId: 'uk-diving', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS }
  ];
}

export function buildInitialCountriesRef(): CountryRecord[] {
  return [
    { id: 'cnt-eg', name: 'جمهورية مصر العربية', code: 'EG', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cnt-sa', name: 'المملكة العربية السعودية', code: 'SA', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cnt-ae', name: 'الإمارات العربية المتحدة', code: 'AE', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cnt-jo', name: 'المملكة الأردنية الهاشمية', code: 'JO', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS }
  ];
}

export function buildInitialCitiesRef(): CityRecord[] {
  return [
    // Egypt
    { id: 'cty-hrg', countryId: 'cnt-eg', name: 'الغردقة', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-gouna', countryId: 'cnt-eg', name: 'الجونة', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-sharm', countryId: 'cnt-eg', name: 'شرم الشيخ', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-marsa', countryId: 'cnt-eg', name: 'مرسى علم', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-dahab', countryId: 'cnt-eg', name: 'دهب', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-luxor', countryId: 'cnt-eg', name: 'الأقصر', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-aswan', countryId: 'cnt-eg', name: 'أسوان', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-cairo', countryId: 'cnt-eg', name: 'القاهرة', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Saudi
    { id: 'cty-jeddah', countryId: 'cnt-sa', name: 'جدة', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-alula', countryId: 'cnt-sa', name: 'العلا', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-umluj', countryId: 'cnt-sa', name: 'أملج', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // UAE
    { id: 'cty-dubai', countryId: 'cnt-ae', name: 'دبي', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-abudhabi', countryId: 'cnt-ae', name: 'أبوظبي', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Jordan
    { id: 'cty-aqaba', countryId: 'cnt-jo', name: 'العقبة', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'cty-wadirum', countryId: 'cnt-jo', name: 'وادي رم', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS }
  ];
}

export function buildInitialMeetingPointsRef(): MeetingPointRecord[] {
  return [
    // Hurghada
    { id: 'mp-hrg-marina', countryId: 'cnt-eg', cityId: 'cty-hrg', name: 'مارينا الغردقة الجديدة (Hurghada Marina)', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-hrg-hotel', countryId: 'cnt-eg', cityId: 'cty-hrg', name: 'فندق أو منتجع الإقامة (Hotel Lobby Pick-up)', pointType: 'meeting_point', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-hrg-sherry', countryId: 'cnt-eg', cityId: 'cty-hrg', name: 'ممشى شيري السياحي - وسط المدينة', pointType: 'meeting_point', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-hrg-sahl', countryId: 'cnt-eg', cityId: 'cty-hrg', name: 'بوابة منتجع سهل حشيش وخليج مكادي', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-hrg-orangebay', countryId: 'cnt-eg', cityId: 'cty-hrg', name: 'جزيرة أورانج باي ومحمية الجفتون', pointType: 'site', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // El Gouna
    { id: 'mp-gouna-abutig', countryId: 'cnt-eg', cityId: 'cty-gouna', name: 'مارينا أبوتيج بالجونة (Abu Tig Marina)', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-gouna-downtown', countryId: 'cnt-eg', cityId: 'cty-gouna', name: 'داون تاون الجونة - نقطة التجمع الرئيسية', pointType: 'meeting_point', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Sharm
    { id: 'mp-sharm-naama', countryId: 'cnt-eg', cityId: 'cty-sharm', name: 'خليج نعمة - الممشى السياحي الرئيسي', pointType: 'meeting_point', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-sharm-travco', countryId: 'cnt-eg', cityId: 'cty-sharm', name: 'مارينا ترافكو شرم الشيخ (شرم الميا)', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-sharm-rasmohamed', countryId: 'cnt-eg', cityId: 'cty-sharm', name: 'محمية رأس محمد وتيران', pointType: 'site', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Marsa Alam
    { id: 'mp-marsa-ghalib', countryId: 'cnt-eg', cityId: 'cty-marsa', name: 'بورت غالب مارينا (Port Ghalib Marina)', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Luxor & Aswan & Cairo
    { id: 'mp-luxor-corniche', countryId: 'cnt-eg', cityId: 'cty-luxor', name: 'مرسى الفلوكة بكورنيش النيل - الأقصر', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-aswan-nile', countryId: 'cnt-eg', cityId: 'cty-aswan', name: 'مرسى جزيرة الفنتين والنوبة - أسوان', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-cairo-zamalek', countryId: 'cnt-eg', cityId: 'cty-cairo', name: 'مرسى الزمالك وكورنيش النيل - القاهرة', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Dahab
    { id: 'mp-dahab-bluehole', countryId: 'cnt-eg', cityId: 'cty-dahab', name: 'ممشى المسبط والبلو هول - دهب', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    // Regional
    { id: 'mp-jeddah-obhur', countryId: 'cnt-sa', cityId: 'cty-jeddah', name: 'مرسى أبحر والبحر الأحمر - جدة', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-dubai-marina', countryId: 'cnt-ae', cityId: 'cty-dubai', name: 'دبي مارينا بروميناد (Dubai Marina)', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS },
    { id: 'mp-aqaba-ayla', countryId: 'cnt-jo', cityId: 'cty-aqaba', name: 'مرسى واحة أيلة - العقبة', pointType: 'both', isActive: true, createdAt: SEED_TS, updatedAt: SEED_TS }
  ];
}

async function loadOrSeedCatalog<T>(
  storeName: string,
  lsKey: string,
  buildInitial: () => T[]
): Promise<T[]> {
  const wiped = ensureOneTimeV6CleanReset();
  const existing = wiped ? [] : await readStoreAll<T>(storeName, lsKey);
  if (existing.length > 0) return existing;
  const seeded = buildInitial();
  await replaceStoreAll(storeName, seeded, lsKey);
  return seeded;
}

const LS_REF_ISOLATE_LOGISTICS_UK_KEY = 'zanoza_ref_isolate_logistics_uk_v2';
const LS_REF_UNITKIND_CATS_V3 = 'zanoza_ref_unitkind_cats_v3';
const LS_REF_ISOLATE_LOGISTICS_MFG_KEY = 'zanoza_ref_isolate_logistics_mfg_v2';
const LS_REF_ISOLATE_LOGISTICS_MDL_KEY = 'zanoza_ref_isolate_logistics_mdl_v2';

export const loadEquipmentUnitKindsFromDb = async (): Promise<EquipmentUnitKindItem[]> => {
  const loaded = await loadOrSeedCatalog(
    EQUIPMENT_UNIT_KINDS_STORE_NAME,
    LS_EQ_UNIT_KINDS_FALLBACK,
    buildInitialEquipmentUnitKinds
  );
  let migratedV2 = false;
  let migratedV3 = false;
  try {
    migratedV2 = window.localStorage.getItem(LS_REF_ISOLATE_LOGISTICS_UK_KEY) === '1';
    migratedV3 = window.localStorage.getItem(LS_REF_UNITKIND_CATS_V3) === '1';
  } catch {
    migratedV2 = false;
    migratedV3 = false;
  }
  const needsCatBackfill = loaded.some((uk) => uk.linkedCategoryIds === undefined);
  if (!migratedV2 || !migratedV3 || needsCatBackfill) {
    try {
      window.localStorage.setItem(LS_REF_ISOLATE_LOGISTICS_UK_KEY, '1');
      window.localStorage.setItem(LS_REF_UNITKIND_CATS_V3, '1');
    } catch {
      // ignore
    }
    const seeds = buildInitialEquipmentUnitKinds();
    const seedMap = new Map(seeds.map((s) => [s.id, s]));
    const updated = loaded.map((uk) => {
      const seed = seedMap.get(uk.id);
      if (!seed) {
        return uk.linkedCategoryIds !== undefined
          ? uk
          : { ...uk, linkedCategoryIds: uk.defaultCategoryId ? [uk.defaultCategoryId] : [], excludedCategoryIds: [] };
      }
      return {
        ...uk,
        domainScope: uk.id === 'uk-car' || uk.id === 'uk-safari-4x4' ? seed.domainScope : uk.domainScope,
        name: uk.id === 'uk-car' && uk.name === 'سيارة' ? seed.name : uk.name,
        linkedCategoryIds:
          uk.linkedCategoryIds !== undefined ? uk.linkedCategoryIds : (seed.linkedCategoryIds ?? []),
        excludedCategoryIds:
          uk.excludedCategoryIds !== undefined ? uk.excludedCategoryIds : (seed.excludedCategoryIds ?? [])
      };
    });
    const existingIds = new Set(updated.map((u) => u.id));
    for (const seed of seeds) {
      if (!existingIds.has(seed.id)) {
        updated.push(seed);
      }
    }
    await saveEquipmentUnitKindsToDb(updated);
    return updated;
  }
  return loaded;
};
export const saveEquipmentUnitKindsToDb = (items: EquipmentUnitKindItem[]) =>
  replaceStoreAll(EQUIPMENT_UNIT_KINDS_STORE_NAME, items, LS_EQ_UNIT_KINDS_FALLBACK);
export const resetEquipmentUnitKindsDb = async () => {
  const seeded = buildInitialEquipmentUnitKinds();
  await saveEquipmentUnitKindsToDb(seeded);
  return seeded;
};

export const loadManufacturersFromDb = async (): Promise<ManufacturerRecord[]> => {
  const loaded = await loadOrSeedCatalog(
    MANUFACTURERS_STORE_NAME,
    LS_MANUFACTURERS_FALLBACK,
    buildInitialManufacturers
  );
  let migrated = false;
  try {
    migrated = window.localStorage.getItem(LS_REF_ISOLATE_LOGISTICS_MFG_KEY) === '1';
  } catch {
    migrated = false;
  }
  if (!migrated || loaded.some((m) => m.linkedUnitKindIds === undefined)) {
    try {
      window.localStorage.setItem(LS_REF_ISOLATE_LOGISTICS_MFG_KEY, '1');
    } catch {
      // ignore
    }
    const seedMap = new Map(buildInitialManufacturers().map((s) => [s.id, s]));
    const upgraded = loaded.map((m) => {
      const seed = seedMap.get(m.id);
      if (!seed) {
        return m.linkedUnitKindIds !== undefined ? m : { ...m, linkedUnitKindIds: [] };
      }
      const existingKinds = m.linkedUnitKindIds ?? [];
      const mergedKinds = Array.from(new Set([...existingKinds, ...(seed.linkedUnitKindIds ?? [])]));
      return {
        ...m,
        applicableTo: seed.applicableTo,
        linkedUnitKindIds: mergedKinds
      };
    });
    await saveManufacturersToDb(upgraded);
    return upgraded;
  }
  return loaded;
};
export const saveManufacturersToDb = (items: ManufacturerRecord[]) =>
  replaceStoreAll(MANUFACTURERS_STORE_NAME, items, LS_MANUFACTURERS_FALLBACK);
export const resetManufacturersDb = async () => {
  const seeded = buildInitialManufacturers();
  await saveManufacturersToDb(seeded);
  return seeded;
};

export const loadManufacturerModelsFromDb = async (): Promise<ManufacturerModelRecord[]> => {
  const loaded = await loadOrSeedCatalog(
    MANUFACTURER_MODELS_STORE_NAME,
    LS_MFG_MODELS_FALLBACK,
    buildInitialManufacturerModels
  );
  let migrated = false;
  try {
    migrated = window.localStorage.getItem(LS_REF_ISOLATE_LOGISTICS_MDL_KEY) === '1';
  } catch {
    migrated = false;
  }
  const seedMap = new Map(buildInitialManufacturerModels().map((s) => [s.id, s]));
  const needsUpgrade =
    !migrated ||
    loaded.some((mdl) => {
      const seed = seedMap.get(mdl.id);
      return seed && mdl.unitKindId === undefined && seed.unitKindId !== undefined;
    });
  if (needsUpgrade) {
    try {
      window.localStorage.setItem(LS_REF_ISOLATE_LOGISTICS_MDL_KEY, '1');
    } catch {
      // ignore
    }
    const upgraded = loaded.map((mdl) => {
      const seed = seedMap.get(mdl.id);
      if (!seed) return mdl;
      return {
        ...mdl,
        applicableTo: seed.applicableTo,
        unitKindId: seed.unitKindId ?? mdl.unitKindId
      };
    });
    await saveManufacturerModelsToDb(upgraded);
    return upgraded;
  }
  return loaded;
};
export const saveManufacturerModelsToDb = (items: ManufacturerModelRecord[]) =>
  replaceStoreAll(MANUFACTURER_MODELS_STORE_NAME, items, LS_MFG_MODELS_FALLBACK);
export const resetManufacturerModelsDb = async () => {
  const seeded = buildInitialManufacturerModels();
  await saveManufacturerModelsToDb(seeded);
  return seeded;
};

export const loadCountriesRefFromDb = () =>
  loadOrSeedCatalog(COUNTRIES_REF_STORE_NAME, LS_COUNTRIES_FALLBACK, buildInitialCountriesRef);
export const saveCountriesRefToDb = (items: CountryRecord[]) =>
  replaceStoreAll(COUNTRIES_REF_STORE_NAME, items, LS_COUNTRIES_FALLBACK);
export const resetCountriesRefDb = async () => {
  const seeded = buildInitialCountriesRef();
  await saveCountriesRefToDb(seeded);
  return seeded;
};

export const loadCitiesRefFromDb = () =>
  loadOrSeedCatalog(CITIES_REF_STORE_NAME, LS_CITIES_FALLBACK, buildInitialCitiesRef);
export const saveCitiesRefToDb = (items: CityRecord[]) =>
  replaceStoreAll(CITIES_REF_STORE_NAME, items, LS_CITIES_FALLBACK);
export const resetCitiesRefDb = async () => {
  const seeded = buildInitialCitiesRef();
  await saveCitiesRefToDb(seeded);
  return seeded;
};

export const loadMeetingPointsRefFromDb = () =>
  loadOrSeedCatalog(MEETING_POINTS_REF_STORE_NAME, LS_MEETING_POINTS_FALLBACK, buildInitialMeetingPointsRef);
export const saveMeetingPointsRefToDb = (items: MeetingPointRecord[]) =>
  replaceStoreAll(MEETING_POINTS_REF_STORE_NAME, items, LS_MEETING_POINTS_FALLBACK);
export const resetMeetingPointsRefDb = async () => {
  const seeded = buildInitialMeetingPointsRef();
  await saveMeetingPointsRefToDb(seeded);
  return seeded;
};

export function buildInitialCostCatalogRef(): CostCatalogRefItem[] {
  return [
    // بنود صاحب النشاط (التكلفة الداخلية)
    {
      id: 'cc-int-captain',
      scope: 'internal',
      baseCategory: 'crew',
      name: 'ربان / قائد المركب أو الرحلة',
      description: 'أجر القبطان أو القائد الأساسي للتشغيلة',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-crew',
      scope: 'internal',
      baseCategory: 'crew',
      name: 'طاقم بحارة ومضيفين داخلي',
      description: 'أجور البحارة أو فريق الاستقبال والخدمة الداخلي',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-guide',
      scope: 'internal',
      baseCategory: 'crew',
      name: 'مرشد / مدرب غوص داخلي',
      description: 'مدرب أو مرشد تابع لصاحب النشاط',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-fuel',
      scope: 'internal',
      baseCategory: 'fuel',
      name: 'وقود وسولار وبنزين وزيوت',
      description: 'تكلفة المحروقات للمراكب أو الدراجات الصحراوية',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-marina',
      scope: 'internal',
      baseCategory: 'other',
      name: 'رسوم مارينا ومحمية وتصاريح',
      description: 'تذاكر المحميات البحرية، تراخيص السير، ورسوم الرسو',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-catering',
      scope: 'internal',
      baseCategory: 'other',
      name: 'وجبات غداء ومشروبات وضيافة',
      description: 'تكلفة الإعاشة والمياه والثلج للفرد أو للرحلة',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-int-supplies',
      scope: 'internal',
      baseCategory: 'other',
      name: 'تجهيزات وصيانة تشغيلية',
      description: 'مستهلكات الرحلة وصيانة دورية خاصة بالتشغيل',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    // أنواع الشركاء (التكلفة الخارجية)
    {
      id: 'cc-ext-rep',
      scope: 'external',
      baseCategory: 'reps',
      name: 'مندوب مبيعات / وسيط حجز',
      description: 'مندوب الفندق أو السمسار الوسيط للحجوزات',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-ext-driver',
      scope: 'external',
      baseCategory: 'transport',
      name: 'سائق / وسيلة نقل خارجية',
      description: 'سائق سيارة أو ميكروباص أو أتوبيس نقل من وإلى الفندق',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-ext-equip-owner',
      scope: 'external',
      baseCategory: 'external_crew',
      name: 'صاحب معدة / باجي / يخت',
      description: 'مالك معدة مؤجرة أو باجي أو مركب مشارك بالتنفيذ',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-ext-guide',
      scope: 'external',
      baseCategory: 'external_crew',
      name: 'مرشد سياحي / مدرب متعاقد (فري لانس)',
      description: 'مرشد أو مدرب خارجي متعاقد بالرحلة أو بالفرد',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-ext-photographer',
      scope: 'external',
      baseCategory: 'external_crew',
      name: 'مصور فوتوغرافي / فيديو خارجي',
      description: 'مصور مرافق للرحلة بنظام التشغيلة أو لكل عميل',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'cc-ext-operator',
      scope: 'external',
      baseCategory: 'external_crew',
      name: 'مشغل / منفذ شريك للنشاط',
      description: 'شركة أو منفذ خارجي يتولى تشغيل جزء من الرحلة',
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export const loadCostCatalogRefFromDb = () =>
  loadOrSeedCatalog(COST_CATALOG_REF_STORE_NAME, LS_COST_CATALOG_FALLBACK, buildInitialCostCatalogRef);
export const saveCostCatalogRefToDb = (items: CostCatalogRefItem[]) =>
  replaceStoreAll(COST_CATALOG_REF_STORE_NAME, items, LS_COST_CATALOG_FALLBACK);
export const resetCostCatalogRefDb = async () => {
  const seeded = buildInitialCostCatalogRef();
  await saveCostCatalogRefToDb(seeded);
  return seeded;
};

export function buildInitialCostCatalogCategories(): CostCatalogCategoryOption[] {
  return [
    {
      id: 'crew',
      scope: 'internal',
      baseCategory: 'crew',
      label: 'طاقم العمل الداخلي',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'fuel',
      scope: 'internal',
      baseCategory: 'fuel',
      label: 'الوقود والمحروقات',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'other',
      scope: 'internal',
      baseCategory: 'other',
      label: 'مصروفات تشغيلية / تصاريح',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'reps',
      scope: 'external',
      baseCategory: 'reps',
      label: 'مندوب مبيعات / وسيط',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'transport',
      scope: 'external',
      baseCategory: 'transport',
      label: 'سائق / نقل خارجي',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'external_crew',
      scope: 'external',
      baseCategory: 'external_crew',
      label: 'صاحب معدة / طاقم متعاقد',
      isBuiltIn: true,
      isActive: true,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export const loadCostCatalogCategoriesFromDb = () =>
  loadOrSeedCatalog(
    COST_CATALOG_CATEGORIES_STORE_NAME,
    LS_COST_CATEGORIES_FALLBACK,
    buildInitialCostCatalogCategories
  );
export const saveCostCatalogCategoriesToDb = (items: CostCatalogCategoryOption[]) =>
  replaceStoreAll(COST_CATALOG_CATEGORIES_STORE_NAME, items, LS_COST_CATEGORIES_FALLBACK);
export const resetCostCatalogCategoriesDb = async () => {
  const seeded = buildInitialCostCatalogCategories();
  await saveCostCatalogCategoriesToDb(seeded);
  return seeded;
};

export function buildInitialPartnerRoleTypes(): PartnerRoleTypeDefinition[] {
  return [
    {
      id: 'prt-activity-owner',
      code: 'activity_owner',
      name: 'صاحب نشاط / رحلة',
      description:
        'منظم أو شركة رحلات وأنشطة سياحية (بحرية، سفاري، جولات) يعرض برامج للحجز المباشر أو إعادة البيع.',
      categoryScope: 'platform_subscriber',
      authRoleKey: 'subscriber_owner',
      personProfileRoles: ['platform_member', 'activity_owner'],
      requiresAssetCreation: 'none',
      order: 1,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-act-license',
          key: 'tourism_license_no',
          label: 'رقم الترخيص السياحي / السجل التجاري',
          fieldType: 'text',
          placeholder: 'مثال: TR-2026-4410',
          required: true
        },
        {
          id: 'fld-act-years',
          key: 'experience_years',
          label: 'سنوات الخبرة التشغيلية',
          fieldType: 'number',
          placeholder: 'مثال: 5',
          required: false
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-act-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية المسؤول المفوض عن النشاط (يُطلب مرة واحدة مهما تعددت الأدوار)',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-act-cr',
          docType: 'commercial_register',
          dedupKey: 'commercial_register',
          label: 'صورة السجل التجاري أو ترخيص وزارة السياحة',
          description: 'إثبات الكيان التشغيلي للرحلات والأنشطة',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-equipment-owner',
      code: 'equipment_owner',
      name: 'صاحب معدة',
      description:
        'مالك يخت، لانش سريع، بيتش باجي، أو معدات غوص وبحرية تشارك في تنفيذ الأنشطة السياحية.',
      categoryScope: 'service_partner',
      authRoleKey: 'equipment_owner',
      personProfileRoles: ['platform_member', 'equipment_owner'],
      requiresAssetCreation: 'equipment',
      order: 2,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-eq-count',
          key: 'fleet_units_count',
          label: 'عدد المعدات المتاحة للتشغيل',
          fieldType: 'number',
          placeholder: 'مثال: 3',
          required: false
        },
        {
          id: 'fld-eq-marina',
          key: 'operating_base',
          label: 'مرسى أو مقر التمركز الرئيسي',
          fieldType: 'text',
          placeholder: 'مثال: مارينا الغردقة / محطة السفاري',
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-eq-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'إثبات هوية مالك المعدة',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-eq-permit',
          docType: 'equipment_permit',
          dedupKey: 'equipment_permit',
          label: 'رخصة أو تصريح تشغيل المعدة',
          description: 'رخصة الملاحة أو تصريح تشغيل الوحدة السياحية',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-eq-photo',
          docType: 'other',
          dedupKey: 'equipment_photo',
          label: 'صورة واضحة للمعدة من الخارج',
          description: 'صورة حديثة للمركب أو المعدة لتسهيل التخصيص والمعاينة',
          required: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-vehicle-owner',
      code: 'vehicle_owner',
      name: 'صاحب سيارة',
      description:
        'مالك سيارة سياحية، فان، ميني باص، أو أتوبيس نقل يتم تكليفها بنقل العملاء من وإلى الفنادق.',
      categoryScope: 'service_partner',
      authRoleKey: 'driver',
      personProfileRoles: ['platform_member', 'driver_vehicle_owner'],
      requiresAssetCreation: 'vehicle',
      order: 3,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-veh-plate',
          key: 'vehicle_plate_no',
          label: 'رقم لوحة السيارة',
          fieldType: 'text',
          placeholder: 'مثال: ط ر م 4812',
          required: true
        },
        {
          id: 'fld-veh-model',
          key: 'vehicle_model_year',
          label: 'ماركة السيارة وسنة الصنع',
          fieldType: 'text',
          placeholder: 'مثال: تويوتا هايس 2024',
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-veh-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'إثبات هوية مالك السيارة',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-veh-license',
          docType: 'vehicle_license',
          dedupKey: 'vehicle_license',
          label: 'صورة رخصة تسيير السيارة (سارية)',
          description: 'الوجهان الأمامي والخلفي لرخصة السيارة',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-veh-photo',
          docType: 'other',
          dedupKey: 'vehicle_photo',
          label: 'صورة واضحة للسيارة',
          description: 'صورة خارجية توضح السيارة واللوحة المعدنية',
          required: true
        },
        {
          id: 'doc-veh-insurance',
          docType: 'insurance',
          dedupKey: 'vehicle_insurance',
          label: 'صورة وثيقة التأمين السياحي',
          description: 'تأمين الركاب والمركبة ساري المفعول',
          required: false,
          requiresExpiryDate: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-driver',
      code: 'driver',
      name: 'سائق',
      description:
        'سائق نقل سياحي ميداني يتولى تنفيذ رحلات التوصيل والاستقبال للسياح عبر المهام اليومية.',
      categoryScope: 'operating_partner',
      authRoleKey: 'driver',
      personProfileRoles: ['platform_member', 'driver_vehicle_owner'],
      requiresAssetCreation: 'none',
      order: 4,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-drv-lic-no',
          key: 'driver_license_no',
          label: 'رقم رخصة القيادة المهنية / السياحية',
          fieldType: 'text',
          placeholder: 'مثال: DRV-99421',
          required: true
        },
        {
          id: 'fld-drv-grade',
          key: 'driver_license_grade',
          label: 'درجة الرخصة',
          fieldType: 'select',
          options: ['أولى مهنية', 'ثانية مهنية', 'ثالثة مهنية', 'خاصة سياحية'],
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-drv-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'إثبات هوية السائق',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-drv-lic',
          docType: 'driver_license',
          dedupKey: 'driver_license',
          label: 'صورة رخصة القيادة المهنية',
          description: 'صورة واضحة لرخصة القيادة السارية',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-tour-guide',
      code: 'tour_guide',
      name: 'مرشد سياحي',
      description:
        'مرشد سياحي ومرافق معتمد لإدارة المجموعات السياحية والشرح الميداني باللغات المختلفة.',
      categoryScope: 'operating_partner',
      authRoleKey: 'tour_guide',
      personProfileRoles: ['platform_member', 'crew_rep'],
      requiresAssetCreation: 'none',
      order: 5,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-guide-langs',
          key: 'spoken_languages',
          label: 'لغات الإرشاد المتقنة',
          fieldType: 'text',
          placeholder: 'مثال: العربية، الإنجليزية، الألمانية',
          required: true
        },
        {
          id: 'fld-guide-card',
          key: 'guide_syndicate_no',
          label: 'رقم ترخيص الإرشاد / النقابة',
          fieldType: 'text',
          placeholder: 'مثال: TG-5521',
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-guide-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية المرشد',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-guide-lic',
          docType: 'other',
          dedupKey: 'guide_syndicate_card',
          label: 'صورة كارنيه نقابة المرشدين / ترخيص الإرشاد',
          description: 'ترخيص مزاولة مهنة الإرشاد السياحي ساري المفعول',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-diver',
      code: 'diver',
      name: 'غطاس',
      description:
        'مدرب أو مرشد غوص وغطس معتمد دولياً (PADI / CDWS / CMAS) لمرافقة رحلات الغوص والبحر.',
      categoryScope: 'operating_partner',
      authRoleKey: 'tour_guide',
      personProfileRoles: ['platform_member', 'crew_rep'],
      requiresAssetCreation: 'none',
      order: 6,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-div-org',
          key: 'diving_cert_level',
          label: 'الاعتماد والرتبة الدولية للغوص',
          fieldType: 'select',
          options: ['PADI Divemaster', 'PADI Open Water Instructor', 'CDWS Guide', 'CMAS 3-Star', 'أخرى'],
          required: true
        },
        {
          id: 'fld-div-cdws',
          key: 'cdws_card_no',
          label: 'رقم بطاقة غرفة الغوص CDWS أو الاعتماد',
          fieldType: 'text',
          placeholder: 'مثال: CDWS-88120',
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-div-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية الغطاس',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-div-cert',
          docType: 'equipment_permit',
          dedupKey: 'diving_certification_card',
          label: 'صورة شهادة الغوص الدولية / كارنيه CDWS',
          description: 'إثبات اعتماد الغطاس والإنقاذ الساري',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-delegate',
      code: 'delegate',
      name: 'مندوب',
      description:
        'مندوب مبيعات وتشغيل وتسكين ميداني يتابع الحجوزات وتنسيق العملاء مع الفنادق والمراسي.',
      categoryScope: 'operating_partner',
      authRoleKey: 'delegate',
      personProfileRoles: ['platform_member', 'crew_rep'],
      requiresAssetCreation: 'none',
      order: 7,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-rep-zone',
          key: 'coverage_zone',
          label: 'نطاق الفنادق أو المنطقة المغطاة',
          fieldType: 'text',
          placeholder: 'مثال: الممشى السياحي / سهل حشيش',
          required: true
        },
        {
          id: 'fld-rep-specialty',
          key: 'delegate_focus',
          label: 'طبيعة عمل المندوب',
          fieldType: 'select',
          options: ['مندوب مبيعات وحجز', 'مندوب تشغيل واستقبال (Airport/Marina)', 'كلاهما'],
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-rep-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية المندوب',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-rep-card',
          docType: 'other',
          dedupKey: 'delegate_authorization',
          label: 'صورة تصريح أو خطاب اعتماد المندوب (اختياري)',
          description: 'بطاقة المندوب السياحي أو تصريح العمل الفندقي إن وُجد',
          required: false
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-trip-coordinator',
      code: 'trip_coordinator',
      name: 'منسق رحلات / أنشطة',
      description:
        'منسق تشغيل يتابع حجوزات الشركة ويرسل عروض أسعار للطاقم (سائقين، مرشدين، غطاسين، معدات) ويعتمد اتفاقات ما قبل الرحلة.',
      categoryScope: 'operating_partner',
      authRoleKey: 'trip_coordinator',
      personProfileRoles: ['platform_member', 'crew_rep'],
      requiresAssetCreation: 'none',
      order: 8,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-coord-base',
          key: 'operating_base',
          label: 'مركز التنسيق والتشغيل الرئيسي',
          fieldType: 'text',
          placeholder: 'مثال: مارينا الغردقة / مقر الشركة',
          required: false
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-coord-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية منسق الرحلات',
          required: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'prt-bazaar-owner',
      code: 'bazaar_owner',
      name: 'صاحب بازار سياحي',
      description:
        'شريك بازار سياحي ومتجر هدايا يحصل على كود إحالة للسياح وعمولات مبيعات ومشاركة في برامج الرحلات.',
      categoryScope: 'service_partner',
      authRoleKey: 'bazaar_owner',
      personProfileRoles: ['platform_member', 'crew_rep'],
      requiresAssetCreation: 'none',
      order: 9,
      isActive: true,
      onboardingFields: [
        {
          id: 'fld-baz-loc',
          key: 'bazaar_address',
          label: 'عنوان البازار والمنطقة السياحية',
          fieldType: 'text',
          placeholder: 'مثال: الممشى السياحي — الغردقة',
          required: true
        }
      ],
      requiredDocuments: [
        {
          id: 'doc-baz-id',
          docType: 'national_id',
          dedupKey: 'national_id',
          label: 'صورة بطاقة الرقم القومي أو جواز السفر',
          description: 'توثيق هوية صاحب البازار',
          required: true,
          requiresDocNumber: true
        },
        {
          id: 'doc-baz-lic',
          docType: 'commercial_register',
          dedupKey: 'bazaar_license',
          label: 'ترخيص محل / بازار سياحي أو غرفة السياحة',
          description: 'رخصة المحل أو السجل التجاري للبازار',
          required: true,
          requiresExpiryDate: true,
          requiresDocNumber: true
        }
      ],
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export const loadPartnerRoleTypesFromDb = async (): Promise<PartnerRoleTypeDefinition[]> => {
  const existing = await loadOrSeedCatalog(
    PARTNER_ROLE_TYPES_STORE_NAME,
    LS_PARTNER_ROLE_TYPES_FALLBACK,
    buildInitialPartnerRoleTypes
  );
  const seeded = buildInitialPartnerRoleTypes();
  const missing = seeded.filter((s) => !existing.some((e) => e.id === s.id || e.code === s.code));
  if (missing.length > 0) {
    const merged = [...existing, ...missing];
    await replaceStoreAll(PARTNER_ROLE_TYPES_STORE_NAME, merged, LS_PARTNER_ROLE_TYPES_FALLBACK);
    return merged;
  }
  return existing;
};
export const savePartnerRoleTypesToDb = (items: PartnerRoleTypeDefinition[]) =>
  replaceStoreAll(PARTNER_ROLE_TYPES_STORE_NAME, items, LS_PARTNER_ROLE_TYPES_FALLBACK);
export const resetPartnerRoleTypesDb = async () => {
  const seeded = buildInitialPartnerRoleTypes();
  await savePartnerRoleTypesToDb(seeded);
  return seeded;
};

export function normalizeBrandTextToSanoSa(value: string): string {
  return value
    .replace(/ZanoZa/g, 'SanoSa')
    .replace(/Zanoza/g, 'SanoSa')
    .replace(/Zanosa/g, 'SanoSa')
    .replace(/zanoza\.com/gi, 'sanosa.com')
    .replace(/zanoza\.travel/gi, 'sanosa.travel')
    .replace(/زانوزا/g, 'SanoSa');
}

export function migrateAboutProfileToSanoSa(profile: AboutZanozaProfile): AboutZanozaProfile {
  const seeded = buildInitialAboutZanozaProfile();
  const hasNewSanoSaBenefits = (profile.benefits || []).some(
    (b) => b.id === 'ben-sanosa-domain' || b.id === 'ben-sanosa-wallet'
  );
  const looksLikePreviousDefault =
    profile.id === 'about-zanoza-main' ||
    profile.id === 'about-sanosa-main' ||
    !hasNewSanoSaBenefits;

  if (looksLikePreviousDefault && !hasNewSanoSaBenefits) {
    return seeded;
  }

  return {
    ...profile,
    companyName: normalizeBrandTextToSanoSa(profile.companyName || seeded.companyName),
    tagline: normalizeBrandTextToSanoSa(profile.tagline || seeded.tagline),
    welcomeHeadline: normalizeBrandTextToSanoSa(profile.welcomeHeadline || seeded.welcomeHeadline),
    heroSummary: normalizeBrandTextToSanoSa(profile.heroSummary || seeded.heroSummary),
    aboutTitle: normalizeBrandTextToSanoSa(profile.aboutTitle || seeded.aboutTitle),
    aboutStory: normalizeBrandTextToSanoSa(profile.aboutStory || seeded.aboutStory),
    missionStatement: normalizeBrandTextToSanoSa(
      profile.missionStatement || seeded.missionStatement
    ),
    benefitsSectionTitle: normalizeBrandTextToSanoSa(
      profile.benefitsSectionTitle || seeded.benefitsSectionTitle
    ),
    benefitsSectionSubtitle: normalizeBrandTextToSanoSa(
      profile.benefitsSectionSubtitle || seeded.benefitsSectionSubtitle
    ),
    benefits: (profile.benefits || []).map((b) => ({
      ...b,
      title: normalizeBrandTextToSanoSa(b.title),
      description: normalizeBrandTextToSanoSa(b.description),
      targetAudience: b.targetAudience ? normalizeBrandTextToSanoSa(b.targetAudience) : undefined
    })),
    highlights: (profile.highlights || []).map((h) => ({
      ...h,
      label: normalizeBrandTextToSanoSa(h.label),
      value: normalizeBrandTextToSanoSa(h.value)
    })),
    contactEmail: normalizeBrandTextToSanoSa(profile.contactEmail || seeded.contactEmail || '')
  };
}

export function buildInitialAboutZanozaProfile(): AboutZanozaProfile {
  return {
    id: 'about-sanosa-main',
    companyName: 'شركة SanoSa للسياحة الذكية والتشغيل المتكامل',
    tagline: 'البنية الرقمية الموحدة لإدارة الأنشطة والرحلات وأساطيل التشغيل السياحي',
    welcomeHeadline: 'أهلاً بك في منظومة SanoSa — شريكك الرقمي لإدارة وتشغيل السياحة باحترافية',
    heroSummary:
      'نجمع منظمي الرحلات، ومالكي المراكب والمعدات، وشركات النقل السياحي، والمرشدين والغطاسين والمناديب في شبكة تشغيل واحدة منظمة، تمنحك متجراً خاصاً بدومين مستقل، وإدارة مرنة لأنشطتك ومستحقاتك، وتسوية مالية شفافة في كل رحلة.',
    aboutTitle: 'من نحن — تعرف على شركة SanoSa',
    aboutStory:
      'تأسست شركة SanoSa لتطوير طريقة تشغيل وتسويق الرحلات والأنشطة السياحية في الوجهات البحرية والصحراوية والثقافية. نعمل كمنصة تشغيل متكاملة تربط بين أصحاب الأنشطة والبرامج السياحية، ومقدمي خدمات النقل البري والبحري، ومالكي اليخوت والمعدات، والطاقم الميداني من مرشدين وغطاسين ومناديب مبيعات.\n\nبدلاً من الاعتماد على المكالمات المتفرقة وجداول الورق وتداخل الحسابات، توفر SanoSa بيئة رقمية واحدة تمنحك صفحة عرض مستقلة بدومين خاص، وتنظم إدارة الأنشطة المملوكة والمستأجرة، وتتابع التكاليف والأرباح والمحفظة المالية والتسويات مع شركائك بدقة لحظية.',
    missionStatement:
      'رؤيتنا بناء أكبر شبكة تشغيل سياحي موثقة في المنطقة، حيث يركّز كل شريك على جودة التجربة والخدمة بينما تتكفل منصة SanoSa بالتنظيم والتوزيع والتحصيل والتسوية المالية.',
    benefitsSectionTitle: 'ما الذي تقدمه SanoSa للمشتركين وشركاء التشغيل؟',
    benefitsSectionSubtitle:
      'منظومة أعمال متكاملة تمنحك استقلالية علامتك التجارية وأدوات احترافية لإدارة الأنشطة والأرباح والتسويات المالية.',
    benefits: [
      {
        id: 'ben-sanosa-domain',
        title: 'صفحتك الخاصة لعرض الأنشطة عبر دومين مستقل (Custom Domain)',
        description:
          'امتلك صفحة عرض إلكترونية مستقلة باسم شركتك وعبر Domain خاص بك، لتستقبل حجوزات عملائك المباشرين بهويتك التجارية وأسعارك الخاصة مع تحكم كامل في المجموعات والباقات.',
        targetAudience: 'هويتك الرقمية المستقلة',
        order: 1,
        isActive: true
      },
      {
        id: 'ben-sanosa-owner-lessee',
        title: 'إدارة شاملة لأنشطتك سواء كنت المالك أو مستأجر النشاط',
        description:
          'مرونة كاملة لإدارة رحلاتك وأنشطتك المملوكة لك مباشرةً، أو الأنشطة المستأجرة والمشغّلة لصالح ملاك آخرين، مع تحديد هوامش الربح المباشرة ومتابعة يوميات كل مورد بدقة.',
        targetAudience: 'الملاك والمستأجرون والمشغلون',
        order: 2,
        isActive: true
      },
      {
        id: 'ben-sanosa-costs-profits',
        title: 'إدارة التكاليف المالية واستعراض صافي الأرباح لحظياً',
        description:
          'سجّل بنود التكاليف التشغيلية الثابتة والمتغيرة لكل رحلة ونشاط، واستعرض تقارير الإيرادات وصافي الأرباح الفعلية بعد خصم جميع المصروفات والعمولات في كل تشغيلة.',
        targetAudience: 'الرقابة المالية والربحية',
        order: 3,
        isActive: true
      },
      {
        id: 'ben-sanosa-wallet',
        title: 'محفظة مالية ذكية لتنفيذ التسويات بينك وبين شركائك',
        description:
          'محفظة رقمية موثقة تتابع أرصدتك ومستحقاتك، وتتيح لك إدارة الدفاتر الثنائية وإجراء التحويلات والتسويات المالية بينك وبين شركائك من سائقين وملاك معدات ومناديب بشفافية تامة.',
        targetAudience: 'المحفظة والتسويات المالية',
        order: 4,
        isActive: true
      },
      {
        id: 'ben-sanosa-marketplace',
        title: 'عرض أنشطتك في سوق منصة SanoSa وشبكة الشركاء',
        description:
          'انشر رحلاتك وأنشطتك داخل منصة SanoSa لتصل مباشرة إلى شريحة أوسع من العملاء وشركات السياحة والمناديب المعتمدين، مع حرية تفعيل إعادة البيع وتحديد أسعار الجملة (B2B).',
        targetAudience: 'التوسع وزيادة المبيعات',
        order: 5,
        isActive: true
      },
      {
        id: 'ben-sanosa-verification',
        title: 'ملف توثيق موحد وتنسيق تشغيلي خالٍ من التضارب',
        description:
          'توثق هويتك ورخصك وتصاريحك مرة واحدة فقط دون تكرار، مع جدولة ذكية للمركبات والمراكب والمعدات وتوجيه أوامر التشغيل للطاقم الميداني بدون أي تعارض في المواعيد.',
        targetAudience: 'كافة الشركاء والأسطول',
        order: 6,
        isActive: true
      }
    ],
    highlights: [
      { id: 'stat-1', label: 'استقلالية العرض', value: 'صفحة خاصة بدومينك + سوق منصة SanoSa' },
      { id: 'stat-2', label: 'إدارة مالية ذكية', value: 'تكاليف · أرباح · محفظة وتسويات الشركاء' },
      { id: 'stat-3', label: 'مرونة التشغيل', value: 'للمالك والمستأجر · الطاقم · الأسطول' }
    ],
    contactEmail: 'partners@sanosa.com',
    contactPhone: '+20 100 000 0000',
    headquarters: 'الغردقة — البحر الأحمر، جمهورية مصر العربية',
    updatedAt: SEED_TS
  };
}

export async function loadAboutZanozaFromDb(): Promise<AboutZanozaProfile> {
  const rows = await readStoreAll<AboutZanozaProfile>(ABOUT_ZANOZA_STORE_NAME, LS_ABOUT_ZANOZA_FALLBACK);
  if (rows.length > 0 && rows[0]?.id) {
    const migrated = migrateAboutProfileToSanoSa(rows[0]);
    if (migrated !== rows[0]) {
      await replaceStoreAll(ABOUT_ZANOZA_STORE_NAME, [migrated], LS_ABOUT_ZANOZA_FALLBACK);
    }
    return migrated;
  }
  const seeded = buildInitialAboutZanozaProfile();
  await replaceStoreAll(ABOUT_ZANOZA_STORE_NAME, [seeded], LS_ABOUT_ZANOZA_FALLBACK);
  return seeded;
}

export async function saveAboutZanozaToDb(profile: AboutZanozaProfile): Promise<void> {
  await replaceStoreAll(ABOUT_ZANOZA_STORE_NAME, [profile], LS_ABOUT_ZANOZA_FALLBACK);
}

export async function resetAboutZanozaDb(): Promise<AboutZanozaProfile> {
  const seeded = buildInitialAboutZanozaProfile();
  await saveAboutZanozaToDb(seeded);
  return seeded;
}

export function buildInitialMasterDocumentsCatalog(): MasterDocumentRefItem[] {
  return [
    {
      id: 'mdoc-national-id',
      dedupKey: 'national_id',
      docType: 'national_id',
      label: 'صورة بطاقة الرقم القومي أو جواز السفر',
      description: 'مستند توثيق الهوية الأساسية للمشترك أو الشريك (يُطلب مرة واحدة دون تكرار)',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: false,
      isActive: true,
      order: 1,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-commercial-register',
      dedupKey: 'commercial_register',
      docType: 'commercial_register',
      label: 'صورة السجل التجاري أو الترخيص السياحي',
      description: 'إثبات الكيان التجاري أو ترخيص مزاولة النشاط',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 2,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-tax-card',
      dedupKey: 'tax_card',
      docType: 'other',
      label: 'صورة البطاقة الضريبية',
      description: 'مستند التسجيل الضريبي للشركات والمنشآت والبازارات',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 3,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-bazaar-license',
      dedupKey: 'bazaar_license',
      docType: 'commercial_register',
      label: 'ترخيص محل / بازار سياحي أو غرفة السياحة',
      description: 'رخصة المحل أو موافقة النشاط التجاري والسياحي للبازار',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 4,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-equipment-permit',
      dedupKey: 'equipment_permit',
      docType: 'equipment_permit',
      label: 'رخصة أو تصريح تشغيل المعدة / الملاحة',
      description: 'رخصة الملاحة البحرية أو تصريح تشغيل الباجي والمعدات',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 5,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-equipment-photo',
      dedupKey: 'equipment_photo',
      docType: 'other',
      label: 'صورة واضحة للمعدة من الخارج',
      description: 'صورة حديثة للمركب أو المعدة لتسهيل التخصيص والمعاينة',
      defaultRequired: true,
      requiresDocNumber: false,
      requiresExpiryDate: false,
      isActive: true,
      order: 6,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-driver-license',
      dedupKey: 'driver_license',
      docType: 'driver_license',
      label: 'صورة رخصة القيادة المهنية / السياحية',
      description: 'صورة واضحة لرخصة القيادة السارية',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 7,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-vehicle-license',
      dedupKey: 'vehicle_license',
      docType: 'vehicle_license',
      label: 'صورة رخصة تسيير السيارة (سارية)',
      description: 'الوجهان الأمامي والخلفي لرخصة السيارة',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 8,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-vehicle-photo',
      dedupKey: 'vehicle_photo',
      docType: 'other',
      label: 'صورة واضحة للسيارة',
      description: 'صورة خارجية توضح السيارة واللوحة المعدنية',
      defaultRequired: true,
      requiresDocNumber: false,
      requiresExpiryDate: false,
      isActive: true,
      order: 9,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-vehicle-insurance',
      dedupKey: 'vehicle_insurance',
      docType: 'insurance',
      label: 'صورة وثيقة التأمين السياحي',
      description: 'تأمين الركاب والمركبة أو المنشأة ساري المفعول',
      defaultRequired: false,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 10,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-technical-inspection',
      dedupKey: 'technical_inspection',
      docType: 'technical_inspection',
      label: 'شهادة الفحص الفني والسلامة',
      description: 'تقرير الفحص الفني والسلامة البحرية أو البرية',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 11,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-guide-card',
      dedupKey: 'guide_syndicate_card',
      docType: 'other',
      label: 'صورة كارنيه نقابة المرشدين / ترخيص الإرشاد',
      description: 'ترخيص مزاولة مهنة الإرشاد السياحي ساري المفعول',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 12,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-diving-card',
      dedupKey: 'diving_certification_card',
      docType: 'equipment_permit',
      label: 'صورة شهادة الغوص الدولية / كارنيه CDWS',
      description: 'إثبات اعتماد الغطاس والإنقاذ الساري',
      defaultRequired: true,
      requiresDocNumber: true,
      requiresExpiryDate: true,
      isActive: true,
      order: 13,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-delegate-auth',
      dedupKey: 'delegate_authorization',
      docType: 'other',
      label: 'صورة تصريح أو خطاب اعتماد المندوب',
      description: 'بطاقة المندوب السياحي أو تصريح العمل الفندقي إن وُجد',
      defaultRequired: false,
      requiresDocNumber: false,
      requiresExpiryDate: false,
      isActive: true,
      order: 14,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    },
    {
      id: 'mdoc-venue-photo',
      dedupKey: 'venue_photo',
      docType: 'other',
      label: 'صورة واجهة المقر أو البازار',
      description: 'صورة للمحل أو البازار أو مقر الاستقبال',
      defaultRequired: false,
      requiresDocNumber: false,
      requiresExpiryDate: false,
      isActive: true,
      order: 15,
      createdAt: SEED_TS,
      updatedAt: SEED_TS
    }
  ];
}

export const loadMasterDocumentsCatalogFromDb = () =>
  loadOrSeedCatalog(
    MASTER_DOCUMENTS_CATALOG_STORE_NAME,
    LS_MASTER_DOCUMENTS_FALLBACK,
    buildInitialMasterDocumentsCatalog
  );
export const saveMasterDocumentsCatalogToDb = (items: MasterDocumentRefItem[]) =>
  replaceStoreAll(MASTER_DOCUMENTS_CATALOG_STORE_NAME, items, LS_MASTER_DOCUMENTS_FALLBACK);
export const resetMasterDocumentsCatalogDb = async () => {
  const seeded = buildInitialMasterDocumentsCatalog();
  await saveMasterDocumentsCatalogToDb(seeded);
  return seeded;
};




