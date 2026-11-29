export type PartnerDocumentType =
  | 'driver_license'
  | 'vehicle_license'
  | 'equipment_permit'
  | 'insurance'
  | 'technical_inspection'
  | 'national_id'
  | 'commercial_register'
  | 'other';

export type PartnerDocumentStatus = 'valid' | 'expiring_soon' | 'pending_review' | 'expired';

export interface PartnerDocumentItem {
  id: string;
  ownerUserId: string;
  docType: PartnerDocumentType;
  title: string;
  documentNumber: string;
  relatedAssetId?: string;
  relatedAssetLabel?: string;
  issueDate?: string;
  expiryDate?: string;
  status: PartnerDocumentStatus;
  fileName?: string;
  fileDataUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export const PARTNER_DOC_TYPE_LABELS: Record<PartnerDocumentType, string> = {
  driver_license: 'رخصة قيادة مهنية',
  vehicle_license: 'رخصة تسيير السيارة',
  equipment_permit: 'ترخيص تشغيل المعدة',
  insurance: 'وثيقة تأمين شامل',
  technical_inspection: 'شهادة فحص فني وسلامة',
  national_id: 'بطاقة الرقم القومي / جواز السفر',
  commercial_register: 'سجل تجاري / بطاقة ضريبية',
  other: 'مستند تشغيل آخر'
};

export const PARTNER_DOC_STATUS_LABELS: Record<
  PartnerDocumentStatus,
  { label: string; textCls: string }
> = {
  valid: { label: 'ساري ومعتمد', textCls: 'text-emerald-400' },
  expiring_soon: { label: 'ينتهي قريباً', textCls: 'text-amber-300' },
  pending_review: { label: 'قيد المراجعة', textCls: 'text-cyan-300' },
  expired: { label: 'منتهي الصلاحية', textCls: 'text-rose-400' }
};

export type PartnerEquipmentRequestStatus =
  | 'available'
  | 'accepted'
  | 'in_operation'
  | 'completed'
  | 'declined';

export interface PartnerRequestDecisionRecord {
  bookingId: string;
  partnerUserId: string;
  assignedAssetId?: string;
  assignedAssetLabel?: string;
  status: PartnerEquipmentRequestStatus;
  updatedAt: string;
}
