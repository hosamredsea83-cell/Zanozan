export interface TourPackage {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  city: string;
  category: string;
  /** IDs of included activities and/or trips sold together in this single discounted package */
  itemIds: string[];
  /** Custom fallback item titles when an external/multi-day itinerary step is not yet a standalone catalog item */
  customIncludedTitles?: string[];
  durationLabel: string;
  regularPriceEGP: number;
  packagePriceEGP: number;
  regularPriceEUR: number;
  packagePriceEUR: number;
  sharedTransport: boolean;
  sharedTransportVehicle: string;
  channels: {
    zanozaPlatform: boolean;
    companyWebsite: boolean;
    b2cDirect: boolean;
  };
  highlights?: string[];
  status: 'active' | 'draft';
  ownerId: string;
  ownerName: string;
  ownerCompanyName: string;
  createdAt: string;
  updatedAt?: string;
}

export function computePackageSavings(
  pkg: Pick<TourPackage, 'regularPriceEGP' | 'packagePriceEGP' | 'regularPriceEUR' | 'packagePriceEUR'>,
  currency: 'EGP' | 'EUR'
): {
  regular: number;
  discounted: number;
  savedAmount: number;
  savedPercent: number;
} {
  const regular = currency === 'EGP' ? Math.max(0, pkg.regularPriceEGP || 0) : Math.max(0, pkg.regularPriceEUR || 0);
  const discounted = currency === 'EGP' ? Math.max(0, pkg.packagePriceEGP || 0) : Math.max(0, pkg.packagePriceEUR || 0);
  const savedAmount = Math.max(0, Number((regular - discounted).toFixed(2)));
  const savedPercent =
    regular > 0 && savedAmount > 0 ? Math.min(90, Math.round((savedAmount / regular) * 100)) : 0;
  return { regular, discounted, savedAmount, savedPercent };
}
