import type { QrRecord } from '../schemas/qr-codes.schema';

export type StoreQrGroup = {
  id: string;
  name: string;
  city: string | null;
  active: boolean;
  codes: QrRecord[];
};

export function groupQrCodes(records: readonly QrRecord[]) {
  const groups = new Map<string, StoreQrGroup>();
  const seen = new Set<string>();
  for (const record of records) {
    if (seen.has(record.id)) continue;
    seen.add(record.id);
    let group = groups.get(record.storeId);
    if (!group) {
      group = {
        id: record.storeId,
        name: record.storeName,
        city: record.city,
        active: record.storeActive,
        codes: [],
      };
      groups.set(group.id, group);
    }
    group.codes.push(record);
  }
  return [...groups.values()];
}
