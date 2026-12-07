export type UnverifiedPartnerPolicyMode = 'block_until_verified' | 'allow_with_badge';

export type CoordinatorPenaltyType = 'none' | 'fixed_egp' | 'percentage';

export interface PlatformGovernanceSettings {
  unverifiedPartnerMode: UnverifiedPartnerPolicyMode;
  allowCoordinatorReassign: boolean;
  gracePeriodHours: number;
  penaltyType: CoordinatorPenaltyType;
  penaltyValue: number;
  updatedAt?: string;
}

export const DEFAULT_PLATFORM_GOVERNANCE_SETTINGS: PlatformGovernanceSettings = {
  unverifiedPartnerMode: 'allow_with_badge',
  allowCoordinatorReassign: true,
  gracePeriodHours: 12,
  penaltyType: 'fixed_egp',
  penaltyValue: 150,
  updatedAt: ''
};

export type CrewTargetRoleKey =
  | 'driver'
  | 'tour_guide'
  | 'diver'
  | 'equipment_owner'
  | 'delegate'
  | 'bazaar_owner'
  | 'crew';

export const CREW_TARGET_ROLE_LABELS: Record<CrewTargetRoleKey, string> = {
  driver: 'سائق / نقل سياحي',
  tour_guide: 'مرشد سياحي',
  diver: 'غطاس / مدرب غوص',
  equipment_owner: 'صاحب معدة تشغيلية',
  delegate: 'مندوب مبيعات / استقبال',
  bazaar_owner: 'صاحب بازار سياحي',
  crew: 'عضو طاقم تشغيل'
};

export type CrewCandidateDispatchStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'closed_taken'
  | 'withdrawn'
  | 'cancelled_by_coordinator';

export interface TripCrewCandidateOffer {
  candidateId: string;
  candidateName: string;
  candidatePhone?: string;
  candidateRoleKey: string;
  isSubscriber: boolean;
  isExternalToCompany: boolean;
  verificationStatus?: 'verified' | 'pending_review' | 'rejected';
  status: CrewCandidateDispatchStatus;
  selectedAssetId?: string;
  selectedAssetLabel?: string;
  respondedAt?: string;
  rejectionReason?: string;
  responseNote?: string;
  withdrawalPenaltyEGP?: number;
  penaltyWaived?: boolean;
}

export interface TripCrewDispatchOffer {
  id: string;
  bookingId: string;
  bookingKind: 'activity_booking' | 'trip_booking';
  bookingCode: string;
  activityId?: string;
  activityName: string;
  companyOwnerId: string;
  companyName: string;
  sourceType: 'company_own' | 'resale_markup';
  coordinatorUserId: string;
  coordinatorName: string;
  tripDate: string;
  slotLabel: string;
  routeFrom: string;
  routeTo: string;
  targetRole: CrewTargetRoleKey;
  targetRoleLabel: string;
  dispatchMode: 'subscriber_broadcast' | 'internal_agreement';
  offeredAmountEGP: number;
  offeredAmountEUR: number;
  currency: 'EGP' | 'EUR';
  notes?: string;
  candidates: TripCrewCandidateOffer[];
  winnerCandidateId?: string;
  winnerCandidateName?: string;
  winnerAssetId?: string;
  winnerAssetLabel?: string;
  overallStatus:
    | 'open_broadcast'
    | 'assigned'
    | 'internal_agreed'
    | 'completed'
    | 'cancelled';
  agreementApprovedByCoordinator?: boolean;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerPenaltyRecord {
  id: string;
  dispatchId: string;
  bookingId: string;
  bookingCode: string;
  partnerId: string;
  partnerName: string;
  companyOwnerId: string;
  amountEGP: number;
  reason: string;
  hoursBeforeTrip: number;
  waivedByGracePeriod: boolean;
  createdAt: string;
}

export interface CoordinatorNotification {
  id: string;
  companyOwnerId: string;
  kind:
    | 'new_booking'
    | 'offer_accepted'
    | 'offer_rejected'
    | 'partner_withdrawn'
    | 'reassigned';
  title: string;
  body: string;
  bookingId?: string;
  dispatchId?: string;
  read: boolean;
  createdAt: string;
}
