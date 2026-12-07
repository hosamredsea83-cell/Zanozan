import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Compass,
  Gift,
  Heart,
  Layers,
  Menu,
  Package,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Star,
  Ticket,
  User,
  X,
  Globe,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { resolveUserRoleKey, type AppUser } from '../../types/auth';
import type { SubscriberSiteSettings } from '../../types/theme';
import {
  getNationalityDisplayLabel,
  isEgyptianNationality
} from '../../utils/customerEligibility';
import {
  ALL_CUSTOMER_LANGUAGE_OPTIONS,
  getCachedDynamicTranslation,
  hasArabicChars,
  IS_TRANSLATION_API_PAUSED,
  STOREFRONT_LANGUAGES,
  translateDynamicTexts
} from '../../utils/i18nJson';
import { tCustomerUi } from '../../utils/customerUiI18n';

export type CustomerPortalSection =
  | 'catalog'
  | 'collections'
  | 'packages'
  | 'offers'
  | 'my_bookings'
  | 'favorites'
  | 'reviews'
  | 'account';

interface CustomerMasterLayoutProps {
  activeSection: CustomerPortalSection;
  onSelectSection: (section: CustomerPortalSection) => void;
  currency?: 'EGP' | 'EUR';
  onChangeCurrency?: (currency: 'EGP' | 'EUR') => void;
  lang: string;
  onChangeLang: (lang: string) => void;
  catalogCount: number;
  collectionsCount: number;
  packagesCount?: number;
  offersCount: number;
  myBookingsCount: number;
  favoritesCount: number;
  reviewsCount: number;
  currentUser: AppUser;
  allUsers?: AppUser[];
  onSwitchUser?: (user: AppUser) => void;
  onOpenAuthModal?: () => void;
  isAuthenticatedSession?: boolean;
  siteSettings?: SubscriberSiteSettings;
  children: React.ReactNode;
}

export const CustomerMasterLayout: React.FC<CustomerMasterLayoutProps> = ({
  activeSection,
  onSelectSection,
  lang,
  onChangeLang,
  catalogCount,
  collectionsCount,
  packagesCount = 0,
  offersCount,
  myBookingsCount,
  favoritesCount,
  reviewsCount,
  currentUser,
  allUsers = [],
  onSwitchUser,
  onOpenAuthModal,
  isAuthenticatedSession = false,
  siteSettings,
  children
}) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [dynamicNatTick, setDynamicNatTick] = useState(0);

  const isRtl = lang === 'ar';
  const isCustomerAccount = resolveUserRoleKey(currentUser) === 'customer';
  const t = (enText: string, arText: string) => tCustomerUi(lang, enText, arText);

  useEffect(() => {
    if (IS_TRANSLATION_API_PAUSED) return;
    const nat = (currentUser.nationality || '').trim();
    if (!nat || lang === 'ar') return;
    const base = getNationalityDisplayLabel(nat, lang);
    if (!hasArabicChars(base) || getCachedDynamicTranslation(nat, lang)) return;
    let cancelled = false;
    void translateDynamicTexts([nat], lang).then((res) => {
      if (!cancelled && Object.keys(res).length > 0) {
        setDynamicNatTick((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentUser.nationality, lang]);

  const resolvedSidebarNationality = (() => {
    const nat = (currentUser.nationality || '').trim();
    if (!nat) return '';
    const base = getNationalityDisplayLabel(nat, lang);
    if (lang === 'ar' || !hasArabicChars(base)) return base;
    void dynamicNatTick;
    return getCachedDynamicTranslation(nat, lang) || base;
  })();

  const languageOptions = isCustomerAccount
    ? ALL_CUSTOMER_LANGUAGE_OPTIONS.map((o) => ({
        code: o.code,
        nativeLabel: o.nativeLabel,
        label: o.labelEn
      }))
    : STOREFRONT_LANGUAGES;

  const navItems: {
    id: CustomerPortalSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'catalog',
      label: t('Explore Activities', 'استكشاف الأنشطة'),
      icon: Compass,
      count: catalogCount
    },
    {
      id: 'collections',
      label: t('Collections', 'المجموعات'),
      icon: Layers,
      count: collectionsCount
    },
    {
      id: 'packages',
      label: t('Discounted Packages', 'الباقات المخفضة'),
      icon: Package,
      count: packagesCount
    },
    {
      id: 'offers',
      label: t('Seasonal Offers', 'العروض والخصومات'),
      icon: Gift,
      count: offersCount
    },
    {
      id: 'my_bookings',
      label: t('My Bookings', 'حجوزاتي وتذاكري'),
      icon: Ticket,
      count: myBookingsCount
    },
    {
      id: 'favorites',
      label: t('Saved Favorites', 'المفضلة المحفوظة'),
      icon: Heart,
      count: favoritesCount
    },
    {
      id: 'reviews',
      label: t('Guest Reviews', 'تقييمات السياح'),
      icon: Star,
      count: reviewsCount
    },
    {
      id: 'account',
      label: t('My Account & Help', 'حسابي والدعم'),
      icon: User
    }
  ];

  const headerLinks: { id: CustomerPortalSection; label: string }[] = [
    { id: 'catalog', label: t('Experiences', 'الأنشطة') },
    { id: 'collections', label: t('Collections', 'المجموعات') },
    { id: 'packages', label: t('Packages', 'الباقات') },
    { id: 'offers', label: t('Offers', 'العروض') },
    { id: 'my_bookings', label: t('My Tickets', 'تذاكري') },
    { id: 'reviews', label: t('Reviews', 'التقييمات') }
  ];

  const handleSelect = (section: CustomerPortalSection) => {
    onSelectSection(section);
    setIsMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Customer-Only Sidebar (Dedicated Customer Navigation & Preferences) */}
      <aside
        className={`fixed top-0 bottom-0 ${isRtl ? 'right-0' : 'left-0'} z-50 bg-slate-950 border-${
          isRtl ? 'l' : 'r'
        } border-slate-800/80 flex flex-col justify-between transition-all duration-300 ${
          isMobileSidebarOpen
            ? 'translate-x-0'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        } ${isSidebarCollapsed ? 'w-20' : 'w-68'}`}
      >
        {/* Sidebar Top Brand & Collapse */}
        <div>
          <div
            className={`h-16 px-4 flex items-center border-b border-slate-800/80 ${
              isCollapsedClass(isSidebarCollapsed)
            }`}
          >
            {!isSidebarCollapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                {siteSettings?.logoUrl && (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white tracking-tight truncate">
                    {siteSettings?.siteName || 'SanoSa Travel'}
                  </div>
                  {siteSettings?.domain && (
                    <div className="text-[10px] text-cyan-300 font-mono truncate" dir="ltr">
                      {siteSettings.domain}
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-colors"
                title={
                  isSidebarCollapsed
                    ? t('Expand menu', 'توسيع القائمة')
                    : t('Collapse menu', 'طي القائمة')
                }
              >
                {isSidebarCollapsed ? (
                  <PanelRightOpen className="w-4 h-4 text-cyan-400" />
                ) : (
                  <PanelRightClose className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Customer Navigation Items */}
          <nav className="p-3 space-y-1 text-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={item.label}
                  className={`w-full flex items-center ${
                    isSidebarCollapsed ? 'justify-center px-0' : 'justify-between px-3'
                  } py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-cyan-600/20 text-cyan-300 font-bold border border-cyan-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.id === 'favorites'
                          ? 'text-rose-400'
                          : isActive
                            ? 'text-cyan-400'
                            : 'text-slate-400'
                      }`}
                    />
                    {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!isSidebarCollapsed && typeof item.count === 'number' && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Nationality-Locked Pricing & Scope Summary + Language inside Customer Sidebar */}
          {!isSidebarCollapsed && (
            <div className="mx-3 mt-2 pt-3 border-t border-slate-800/80 space-y-3 text-xs">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 space-y-1.5">
                <div className="text-[11px] text-slate-400">
                  {t('Auto Pricing by Nationality', 'التسعير التلقائي حسب الجنسية')}
                </div>
                <div className="font-bold text-white">
                  {currentUser.nationality
                    ? resolvedSidebarNationality
                    : t('Pending nationality setup', 'بانتظار تحديد الجنسية')}
                </div>
                <div className="text-[11px] text-emerald-300 font-medium">
                  {currentUser.nationality
                    ? isEgyptianNationality(currentUser.nationality)
                      ? t('Egyptian Rate (EGP)', 'السعر المصري فقط (ج.م)')
                      : t('Foreigner Rate (EUR €)', 'السعر الأجنبي فقط (€)')
                    : t('Set nationality to unlock prices', 'حدد الجنسية لعرض الأسعار')}
                </div>
                <div className="pt-1 border-t border-slate-800 text-[11px] text-cyan-300">
                  {currentUser.customerScope === 'company'
                    ? `${t('Company Client:', 'عميل شركة:')} ${
                        currentUser.registeredCompanyName || currentUser.companyName
                      }`
                    : t('Platform Client · All Companies', 'عميل منصة · جميع الشركات')}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">
                  {t('Language', 'لغة العرض (ترجمة تلقائية)')}
                </div>
                <select
                  value={lang}
                  onChange={(e) => onChangeLang(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-semibold focus:outline-none focus:border-cyan-500"
                >
                  {languageOptions.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel} ({opt.label})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Customer Sidebar Footer Info */}
        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => handleSelect('account')}
            className={`w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-900 transition-colors ${
              isSidebarCollapsed ? 'justify-center' : isRtl ? 'text-right' : 'text-left'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 flex items-center justify-center text-xs font-bold shrink-0">
              {currentUser.avatarInitials}
            </div>
            {!isSidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
                <div className="text-[11px] text-slate-400 font-mono truncate">
                  {currentUser.phone}
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={`${
          isRtl
            ? isSidebarCollapsed
              ? 'lg:mr-20'
              : 'lg:mr-68'
            : isSidebarCollapsed
              ? 'lg:ml-20'
              : 'lg:ml-68'
        } min-h-screen flex flex-col transition-all duration-300`}
      >
        {/* Customer-Only Top Header (Strict 3-Zone Top Bar Contract) */}
        <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white lg:hidden"
                aria-label={t('Open customer menu', 'فتح قائمة العميل')}
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelect('catalog')}
                className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteSettings?.logoUrl && (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                  />
                )}
                <span className="max-w-[200px] sm:max-w-[260px] truncate">
                  {siteSettings?.siteName || 'SanoSa'}
                </span>
                {siteSettings?.domain && (
                  <span
                    className="hidden xl:inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-cyan-300 bg-cyan-950/50 border border-cyan-500/30 px-2 py-0.5 rounded-md"
                    dir="ltr"
                  >
                    <Globe className="w-2.5 h-2.5" />
                    {siteSettings.domain}
                  </span>
                )}
              </button>
            </div>

            {/* Zone 2: 5 Clean Single-Line Nav Links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              {headerLinks.map((lnk) => (
                <button
                  key={lnk.id}
                  type="button"
                  onClick={() => handleSelect(lnk.id)}
                  className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
                    activeSection === lnk.id
                      ? 'text-cyan-300 border-cyan-400'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {lnk.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Primary Account / Booking Action */}
            <div className="flex items-center gap-2 shrink-0 relative">
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="max-w-[120px] truncate">{currentUser.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {isAccountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsAccountMenuOpen(false)}
                  />
                  <div
                    className={`absolute ${
                      isRtl ? 'left-0' : 'right-0'
                    } top-full mt-2 w-72 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-2 z-50 text-xs`}
                  >
                    <div className="px-2.5 py-2 border-b border-slate-800 mb-1.5">
                      <div className="font-bold text-white">{currentUser.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {t('Customer Account', 'حساب عميل · بوابة الحجز المباشر')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        handleSelect('my_bookings');
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-200 hover:bg-slate-800 transition-colors"
                    >
                      <span>{t('My Bookings & Tickets', 'حجوزاتي وتذاكري')}</span>
                      <span className="font-mono tabular-nums text-cyan-300">
                        {myBookingsCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        handleSelect('favorites');
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-slate-200 hover:bg-slate-800 transition-colors"
                    >
                      <span>{t('Saved Favorites', 'المفضلة المحفوظة')}</span>
                      <span className="font-mono tabular-nums text-rose-300">
                        {favoritesCount}
                      </span>
                    </button>

                    {onOpenAuthModal && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          onOpenAuthModal();
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-emerald-300 hover:bg-slate-800 transition-colors mt-1 border-t border-slate-800 pt-2"
                      >
                        <span>
                          {isAuthenticatedSession
                            ? t('Manage Verified Session', 'إدارة الجلسة الموثقة')
                            : t('Sign In / Create Account', 'تسجيل الدخول / إنشاء حساب')}
                        </span>
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onSwitchUser && allUsers.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
                        <div className="px-2 text-[11px] text-slate-400">
                          {t('Switch Account', 'التبديل السريع للحسابات')}
                        </div>
                        <div className="max-h-40 overflow-y-auto space-y-0.5">
                          {allUsers.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                onSwitchUser(u);
                                setIsAccountMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                                u.id === currentUser.id
                                  ? 'bg-cyan-600/20 text-cyan-300'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <span className="truncate">{u.name}</span>
                              {u.id === currentUser.id && (
                                <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Customer Content */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Customer-Only Dedicated Footer */}
        <footer className="border-t border-slate-800/80 bg-slate-950 py-8 text-xs text-slate-400">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                {siteSettings?.logoUrl && (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.siteName}
                    className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-slate-700 shrink-0"
                  />
                )}
                <div>
                  <div className="text-sm font-bold text-white">
                    {siteSettings?.siteName ||
                      t('SanoSa · Direct Tourist Booking Portal', 'SanoSa · بوابة السائح والحجز المباشر')}
                  </div>
                  {siteSettings?.domain && (
                    <div className="text-[11px] font-mono text-cyan-300" dir="ltr">
                      {siteSettings.domain}
                    </div>
                  )}
                </div>
              </div>
              <p className="leading-relaxed text-slate-400">
                {siteSettings?.siteTagline ||
                  t(
                    'Transparent sea cruises, desert safaris, and diving bookings with verified e-tickets and 7-day support.',
                    'منصة حجز الرحلات البحرية والسفاري والغوص بأسعار شفافة وتذاكر إلكترونية معتمدة مع دعم مباشر طوال أيام الأسبوع.'
                  )}
              </p>
              {(siteSettings?.contactPhone || siteSettings?.contactEmail || siteSettings?.city) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300 pt-1">
                  {siteSettings.contactPhone && (
                    <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                      <Phone className="w-3 h-3 text-cyan-400" />
                      {siteSettings.contactPhone}
                    </span>
                  )}
                  {siteSettings.contactEmail && (
                    <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                      <Mail className="w-3 h-3 text-cyan-400" />
                      {siteSettings.contactEmail}
                    </span>
                  )}
                  {siteSettings.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      {siteSettings.address || siteSettings.city}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-200">
                {t('Quick Customer Links', 'روابط العميل السريعة')}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                <button
                  type="button"
                  onClick={() => handleSelect('catalog')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Explore Activities', 'تصفح الأنشطة')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('collections')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Collections', 'المجموعات')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('packages')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Packages', 'الباقات')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('offers')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Seasonal Offers', 'العروض والخصومات')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('my_bookings')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Track My Booking', 'تتبع حجزي')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('reviews')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Guest Reviews', 'تقييمات السياح')}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('account')}
                  className="hover:text-cyan-300 transition-colors"
                >
                  {t('Site Policy & Help', 'سياسة الموقع والإلغاء')}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-200">
                {t('Site Policy & Booking Protection', 'سياسة الموقع وضمان الحجز')}
              </div>
              <p className="text-slate-400 leading-relaxed">
                {siteSettings?.sitePolicy ||
                  t(
                    'Your tickets and bookings are protected and accessible only via your verified phone + booking code or personal account.',
                    'بيانات حجوزاتك وتذاكرك محمية ولا تُعرض إلا برقم الهاتف وكود الحجز أو من خلال حسابك الشخصي.'
                  )}
              </p>
              {siteSettings?.privacyPolicySummary && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {siteSettings.privacyPolicySummary}
                </p>
              )}
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

function isCollapsedClass(isCollapsed: boolean): string {
  return isCollapsed ? 'justify-center' : 'justify-between';
}
