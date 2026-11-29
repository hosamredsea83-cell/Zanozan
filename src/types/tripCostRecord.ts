import type { CostEntityType } from './operationalCost';
import type { OperationalCostPaxCounts } from '../components/finance/OperationalCostTableCard';

export interface TripRecordCurrencyTotals {
  EGP: number;
  USD: number;
  EUR: number;
}

export interface TripCostRecordItemLine {
  itemId: string;
  title: string;
  scope: 'internal' | 'external';
  pricingBasis: 'per_person' | 'fixed_trip';
  categoryLabel?: string;
  assignedProfileId?: string;
  assignedProfileName?: string;
  assignedProfilePhone?: string;
  totalsByCurrency: TripRecordCurrencyTotals;
}

export interface TripFinancialRecord {
  id: string;
  entityType: CostEntityType;
  entityId: string;
  entityName: string;
  entityCity?: string;
  recordDate: string; // YYYY-MM-DD (trip/operational file date)
  effectiveEndDate?: string;
  profileId?: string;
  profileName?: string;
  paxCounts: OperationalCostPaxCounts;
  items: TripCostRecordItemLine[];
  internalCostsByCurrency: TripRecordCurrencyTotals;
  externalCostsByCurrency: TripRecordCurrencyTotals;
  totalCostsByCurrency: TripRecordCurrencyTotals;
  revenueByCurrency: TripRecordCurrencyTotals;
  differenceByCurrency: TripRecordCurrencyTotals; // revenue - totalCosts (same as profit)
  profitByCurrency: TripRecordCurrencyTotals;
  matchedBookingsCount: number;
  status: 'approved' | 'completed_transferred';
  costTransferredToOwners: boolean;
  transferredAt?: string;
  transferredItemsCount?: number;
  transferredSummary?: string;
  approvedByUserId?: string;
  approvedByUserName?: string;
  createdAt: string;
  updatedAt: string;
}
