import { z } from 'zod';
import type { StatusBadgeProps } from '@/components/ui/StatusBadge';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';

const roles = new Map([
  ['org:admin', 'Administrator'],
  ['org:member', 'Member'],
  ['org:viewer', 'Viewer'],
]);

const subscriptionStatuses: ReadonlyMap<string, StatusBadgeProps> = new Map([
  ['NONE', { label: 'No subscription' }],
  ['PENDING', { label: 'Pending', tone: 'warning' }],
  ['TRIALING', { label: 'Trial', tone: 'success' }],
  ['ACTIVE', { label: 'Active', tone: 'success' }],
  ['PAST_DUE', { label: 'Past due', tone: 'warning' }],
  ['CANCELED', { label: 'Cancelled', tone: 'warning' }],
  ['EXPIRED', { label: 'Expired', tone: 'danger' }],
  ['PAUSED', { label: 'Paused', tone: 'warning' }],
]);

export function subscriptionStatus(status?: string): StatusBadgeProps {
  return (
    (status && subscriptionStatuses.get(status)) || {
      label: 'Status unavailable',
    }
  );
}

const optionalName = z.string().trim().min(1).max(100);
const emailAddress = z.string().trim().pipe(z.email());

export function accountPresentation(workspace?: VerifiedWorkspace) {
  const profile = workspace?.details?.profile;
  const parts = [profile?.firstName, profile?.lastName].flatMap(value => {
    const parsed = optionalName.safeParse(value);
    return parsed.success ? [parsed.data] : [];
  });
  const email = emailAddress.safeParse(profile?.email);
  const imageUrl = profile?.imageUrl;
  return {
    name: parts.join(' ') || undefined,
    email: email.success ? email.data : undefined,
    imageUrl:
      imageUrl && /^https:\/\/img\.clerk\.com\//i.test(imageUrl)
        ? imageUrl
        : undefined,
    role: roles.get(workspace?.details?.role ?? ''),
    companyName: workspace?.details?.companyName,
  };
}

export function formatSubscriptionDate(value: string, timezone: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return undefined;
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'long',
      timeZone: timezone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(date);
  }
}

export function installedVersion(
  name: string | undefined,
  code: string | undefined,
) {
  const version = name?.trim();
  if (!version) return undefined;
  return code && /^\d+$/.test(code) ? `${version} (${code})` : version;
}
