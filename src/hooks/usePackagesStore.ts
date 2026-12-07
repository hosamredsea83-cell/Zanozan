import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppUser } from '../types/auth';
import type { TourPackage } from '../types/package';
import type { LogAuditEventInput } from './useAuditLogStore';
import { fetchDomainStore, saveDomainStore } from '../services/serverStoreSync';

const PACKAGES_STORAGE_KEY = 'zanoza_tour_packages_v1';

export const INITIAL_TOUR_PACKAGES: TourPackage[] = [
  {
    id: 'pkg-luxor-aswan-01',
    title: 'باقة الأقصر وأسوان الشاملة — معابد الكرنك ووادي الملوك وفيلة',
    description:
      'باقة متكاملة تُباع بسعر واحد مخفّض تجمع زيارة البر الشرقي والغربي بالأقصر، معبد الكرنك ووادي الملوك، ومعبد فيلة والسد العالي والقرية النوبية بأسوان مع تنقلات سياحية مكيّفة.',
    coverUrl: '/src/assets/images/zanoza_yacht_hurghada_1794046061468.jpg',
    city: 'الأقصر وأسوان',
    category: 'باقات سياحية وثقافية',
    itemIds: ['act-yacht-01', 'act-safari-02'],
    customIncludedTitles: [
      'معبد الكرنك وطريق الكباش (الأقصر)',
      'وادي الملوك ومعبد حتشبسوت (البر الغربي)',
      'معبد فيلة والقرية النوبية بالفلوكة (أسوان)'
    ],
    durationLabel: 'يومان / ليلة كاملة',
    regularPriceEGP: 4600,
    packagePriceEGP: 3650,
    regularPriceEUR: 135,
    packagePriceEUR: 105,
    sharedTransport: true,
    sharedTransportVehicle: 'أتوبيس سياحي مكيّف VIP + انتقالات داخلية شاملة',
    channels: {
      zanozaPlatform: true,
      companyWebsite: true,
      b2cDirect: true
    },
    highlights: [
      'خصم باقة مجمّعة يوفر 21% مقارنة بحجز كل نشاط منفرداً',
      'مرشد أثري معتمد ومرافق للبرنامج بالكامل',
      'نقل سياحي مكيّف ومؤكد بين المعالم'
    ],
    status: 'active',
    ownerId: 'user-ahmed',
    ownerName: 'أحمد الشناوي',
    ownerCompanyName: 'الشناوي مارين للسياحة والأنشطة',
    createdAt: '2026-11-10'
  },
  {
    id: 'pkg-redsea-combo-02',
    title: 'باقة البحر الأحمر المزدوجة — يخت ملكي بجزيرة الجفتون + سفاري وغداء بدوي',
    description:
      'باقة يوم كامل بسعر موفّر تجمع إبحار اليخت والسنوركلينج صباحاً ثم انطلاق مغامرة البيتش باجي والسفاري وقت الغروب مع عشاء بدوي.',
    coverUrl: '/src/assets/images/zanoza_safari_desert_1794046062158.jpg',
    city: 'الغردقة',
    category: 'باقات بحر وسفاري',
    itemIds: ['act-yacht-01', 'act-safari-02'],
    durationLabel: 'يوم كامل · 12 ساعة',
    regularPriceEGP: 2350,
    packagePriceEGP: 1850,
    regularPriceEUR: 75,
    packagePriceEUR: 59,
    sharedTransport: true,
    sharedTransportVehicle: 'ميني باص سياحي مكيّف مشترك رقم 7842',
    channels: {
      zanozaPlatform: true,
      companyWebsite: true,
      b2cDirect: true
    },
    highlights: [
      'وفر 500 ج.م مقارنة بالحجز المنفصل للنشاطين',
      'تنسيق زمني مضمون مع سيارة نقل مشتركة من الفندق'
    ],
    status: 'active',
    ownerId: 'user-mohamed',
    ownerName: 'محمد عبد الرحمن',
    ownerCompanyName: 'رد سي إكستريم للرحلات',
    createdAt: '2026-11-12'
  },
  {
    id: 'pkg-family-marine-03',
    title: 'باقة العائلة البحرية — شبه الغواصة البانورامية + ركوب الخيل على الشاطئ',
    description:
      'باقة عائلية مثالية للأطفال والكبار بسعر باقة واحد شامل جولة شبه الغواصة لمشاهدة الشعاب المرجانية وجولة خيل عربي على شاطئ الغردقة.',
    coverUrl: '/src/assets/images/zanoza_glass_boat_1794046062451.jpg',
    city: 'الغردقة',
    category: 'باقات عائلية',
    itemIds: ['act-submarine-04', 'act-horses-05'],
    durationLabel: '5 ساعات',
    regularPriceEGP: 1450,
    packagePriceEGP: 1120,
    regularPriceEUR: 48,
    packagePriceEUR: 36,
    sharedTransport: true,
    sharedTransportVehicle: 'سيارة سياحية مكيّفة خاصة بالعائلة',
    channels: {
      zanozaPlatform: true,
      companyWebsite: true,
      b2cDirect: true
    },
    highlights: [
      'خصم خاص للعائلات بتوفير 23% عن الحجز الفردي',
      'مناسب لجميع الأعمار بدون مجهود بدني شاق'
    ],
    status: 'active',
    ownerId: 'user-tarek',
    ownerName: 'طارق السويفي',
    ownerCompanyName: 'بلو أوشن للغوص والأنشطة البحرية',
    createdAt: '2026-11-15'
  }
];

function readStoredPackages(): TourPackage[] {
  if (typeof window === 'undefined') return INITIAL_TOUR_PACKAGES;
  try {
    const raw = window.localStorage.getItem(PACKAGES_STORAGE_KEY);
    if (!raw) return INITIAL_TOUR_PACKAGES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as TourPackage[])
      : INITIAL_TOUR_PACKAGES;
  } catch {
    return INITIAL_TOUR_PACKAGES;
  }
}

export function usePackagesStore(
  currentUser: AppUser,
  onAuditLog: (input: LogAuditEventInput) => void
) {
  const [packages, setPackages] = useState<TourPackage[]>(() => readStoredPackages());
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetchDomainStore<TourPackage[]>('tour_packages')
      .then((srvData) => {
        if (!active) return;
        if (Array.isArray(srvData) && srvData.length > 0) {
          setPackages(srvData);
        } else {
          void saveDomainStore('tour_packages', packages);
        }
        hasHydratedRef.current = true;
      })
      .catch(() => {
        hasHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PACKAGES_STORAGE_KEY, JSON.stringify(packages));
    } catch {
      // ignore quota errors
    }
    if (hasHydratedRef.current) {
      void saveDomainStore('tour_packages', packages);
    }
  }, [packages]);

  const upsertPackage = useCallback(
    (pkg: TourPackage) => {
      setPackages((prev) => {
        const exists = prev.some((p) => p.id === pkg.id);
        return exists ? prev.map((p) => (p.id === pkg.id ? pkg : p)) : [pkg, ...prev];
      });
      onAuditLog({
        actor: currentUser,
        action: packages.some((p) => p.id === pkg.id) ? 'update' : 'create',
        domain: 'trip_combo',
        entityId: pkg.id,
        entityName: pkg.title,
        summary: `حفظ ${currentUser.name} الباقة السياحية «${pkg.title}» بسعر ${pkg.packagePriceEGP} ج.م / €${pkg.packagePriceEUR}`
      });
    },
    [currentUser, onAuditLog, packages]
  );

  const deletePackage = useCallback(
    (packageId: string) => {
      const target = packages.find((p) => p.id === packageId);
      setPackages((prev) => prev.filter((p) => p.id !== packageId));
      onAuditLog({
        actor: currentUser,
        action: 'delete',
        domain: 'trip_combo',
        entityId: packageId,
        entityName: target?.title || packageId,
        summary: `حذف ${currentUser.name} الباقة السياحية «${target?.title || packageId}»`
      });
    },
    [currentUser, onAuditLog, packages]
  );

  return {
    packages,
    upsertPackage,
    deletePackage
  };
}
