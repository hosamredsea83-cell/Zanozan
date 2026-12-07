export type SupportInquiryStatus = 'open' | 'in_progress' | 'resolved';

export interface CustomerSupportInquiry {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  companyId?: string;
  companyName?: string;
  subject: string;
  message: string;
  status: SupportInquiryStatus;
  createdAt: string;
  updatedAt?: string;
}
