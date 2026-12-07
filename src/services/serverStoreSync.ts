import { idbReadDomainTable, idbWriteDomainTable } from '../db/unifiedLocalDb';

export type ServerStoreDomain =
  | 'bookings_activities'
  | 'bookings_trips'
  | 'in_trip_requests'
  | 'logistics_vehicles'
  | 'finance_state'
  | 'equipments'
  | 'person_profiles'
  | 'bilateral_ledger'
  | 'reviews'
  | 'driver_missions'
  | 'maintenance_blocks'
  | 'audit_logs'
  | 'master_reference'
  | 'user_permissions'
  | 'partner_documents'
  | 'partner_request_decisions'
  | 'trip_cost_records'
  | 'owner_themes'
  | 'owner_site_settings'
  | 'owner_custom_templates'
  | 'subscriber_resale_markups'
  | 'activity_collections'
  | 'tour_packages'
  | 'partner_role_types'
  | 'master_documents_catalog'
  | 'about_zanoza'
  | 'pricing_properties'
  | 'master_addons'
  | 'user_favorites'
  | 'support_inquiries'
  | 'creation_editor_presets'
  | 'pricing_settings'
  | 'coordinator_dispatches'
  | 'partner_penalties'
  | 'coordinator_notifications';

let inMemoryBearerToken: string | null = null;

export function setInMemoryAuthToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export function getInMemoryAuthToken(): string | null {
  return inMemoryBearerToken;
}

export function buildAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (inMemoryBearerToken) {
    headers.Authorization = `Bearer ${inMemoryBearerToken}`;
  }
  return headers;
}

export async function fetchDomainStore<T>(domain: ServerStoreDomain): Promise<T | null> {
  try {
    const res = await fetch(`/api/store/${encodeURIComponent(domain)}`, {
      headers: buildAuthHeaders()
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: T | null };
      if (json?.data !== null && json?.data !== undefined) {
        void idbWriteDomainTable(domain, json.data);
        return json.data;
      }
    }
  } catch {
    // Fall back to unified IndexedDB Local Database
  }

  return await idbReadDomainTable<T>(domain);
}

export async function saveDomainStore<T>(
  domain: ServerStoreDomain,
  data: T
): Promise<boolean> {
  void idbWriteDomainTable(domain, data);
  try {
    const res = await fetch(`/api/store/${encodeURIComponent(domain)}`, {
      method: 'PUT',
      headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ data })
    });
    return res.ok;
  } catch {
    return false;
  }
}
