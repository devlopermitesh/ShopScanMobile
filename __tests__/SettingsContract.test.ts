import { env } from '@/config/env.config';
import { getSettingsLinks } from '@/config/settings-links.config';
import {
  getReport,
  reportExportPath,
} from '@/features/reports/api/reports.api';
import { canExportReport } from '@/features/reports/hooks/useReportExport';
import {
  reportHeader,
  validateReport,
} from '@/features/reports/utils/report-csv';
import {
  accountPresentation,
  formatSubscriptionDate,
  installedVersion,
  subscriptionStatus,
} from '@/features/settings/utils/settings-presentation';
import type { AnalyticsFilters } from '@/features/analytics/schemas/analytics-filters.schema';
import { workspaceSchema } from '@/features/workspace/schemas/workspace.schema';
import type { VerifiedWorkspace } from '@/features/workspace/types/access.types';
import { qrFiles } from '@/lib/native/qr-files';

jest.mock('@/components/feedback/AppToast', () => ({
  showAppToast: jest.fn(),
}));
jest.mock('@/lib/native/qr-files', () => ({
  qrFiles: jest.fn(),
  nativeFileRequestId: () => 'report-request',
}));

const capabilities = {
  limits: { stores: 25 },
  features: { customChannels: true },
};
const response = workspaceSchema.parse({
  user: { id: 'user-a' },
  company: {
    id: 'company-b',
    name: 'Harbor Company',
    timezone: 'Asia/Kolkata',
  },
  permissions: ['reports:read', 'reports:export'],
  entitlements: {
    hasAccess: true,
    status: 'CANCELED',
    planId: 'internal-plan',
    currentPeriodEnd: '2027-01-01T19:00:00.000Z',
    trialEndsAt: null,
    source: 'RAZORPAY',
    capabilities,
    ...capabilities,
  },
});
const workspace: VerifiedWorkspace = {
  sessionId: 'session-a',
  userId: response.user.id,
  companyId: response.company.id,
  timezone: response.company.timezone,
  organizationId: 'org-a',
  permissions: response.permissions,
  details: {
    companyName: response.company.name,
    entitlements: response.entitlements,
    profile: {
      firstName: 'Harbor',
      lastName: 'Owner',
      email: 'harbor@example.com',
      imageUrl: 'https://img.clerk.com/approved-avatar',
    },
    role: 'org:admin',
  },
};
const filters: AnalyticsFilters = { range: 'today', channel: 'counter' };
const day = '2026-11-01';
const end = '2026-11-02';
const filename = `storescan-report-${day}-to-${end}.csv`;
const disposition = `attachment; filename="${filename}"`;
const reportRow = (name: string, channel = 'counter') =>
  `"${day}","${end}","${name}","${channel}","15","12","20","-40"\r\n`;
const validReport = reportHeader + reportRow('Harbor ""Outlet""');

afterEach(() => jest.mocked(qrFiles).mockReset());

test('maps verified Clerk profile and membership role without guessing missing values', () => {
  expect(accountPresentation(workspace)).toEqual({
    name: 'Harbor Owner',
    email: 'harbor@example.com',
    imageUrl: 'https://img.clerk.com/approved-avatar',
    companyName: 'Harbor Company',
    role: 'Administrator',
  });
  expect(
    accountPresentation({
      ...workspace,
      details: {
        companyName: 'Other Workspace',
        role: 'unknown',
        entitlements: response.entitlements,
        profile: {
          imageUrl: 'https://img.clerk.com.example.net/profile',
          email: 'unknown',
        },
      },
    }),
  ).toEqual({
    name: undefined,
    email: undefined,
    imageUrl: undefined,
    companyName: 'Other Workspace',
    role: undefined,
  });
  expect(accountPresentation(undefined).companyName).toBeUndefined();
});

test('keeps verified lifecycle status separate from entitlement access and permissions', () => {
  expect(subscriptionStatus('ACTIVE')).toMatchObject({
    label: 'Active',
    tone: 'success',
  });
  expect(subscriptionStatus('TRIALING')).toMatchObject({ label: 'Trial' });
  expect(subscriptionStatus('CANCELED')).toMatchObject({ label: 'Cancelled' });
  expect(subscriptionStatus('FUTURE')).toMatchObject({
    label: 'Status unavailable',
  });
  expect(subscriptionStatus()).toMatchObject({ label: 'Status unavailable' });
  expect(
    workspaceSchema.parse({
      ...response,
      entitlements: { ...response.entitlements, status: 'FUTURE' },
    }).entitlements.status,
  ).toBe('FUTURE');
  expect(canExportReport(workspace)).toBe(true);
  expect(canExportReport({ ...workspace, permissions: ['reports:read'] })).toBe(
    false,
  );
  expect(
    canExportReport({
      ...workspace,
      details: {
        companyName: 'Company',
        entitlements: { ...response.entitlements, hasAccess: false },
      },
    }),
  ).toBe(false);
  expect(canExportReport(undefined)).toBe(false);
  expect(
    formatSubscriptionDate('2027-01-01T19:00:00.000Z', 'Asia/Kolkata'),
  ).toEqual(
    new Intl.DateTimeFormat(undefined, {
      dateStyle: 'long',
      timeZone: 'Asia/Kolkata',
    }).format(new Date('2027-01-02T00:00:00.000Z')),
  );
  expect(formatSubscriptionDate('bad', 'Asia/Kolkata')).toBeUndefined();
});

test('accepts only configured informational links and native-installed version values', () => {
  expect(getSettingsLinks({ ...env, settingsLinks: undefined })).toEqual({
    support: undefined,
    privacy: undefined,
    terms: undefined,
  });
  expect(
    getSettingsLinks({
      ...env,
      settingsLinks: {
        support: 'mailto:help@example.com',
        privacy: 'https://example.com/legal/privacy',
        terms: 'https://example.com/legal/../billing/start',
      },
    }),
  ).toEqual({
    support: 'mailto:help@example.com',
    privacy: 'https://example.com/legal/privacy',
    terms: undefined,
  });
  expect(
    getSettingsLinks({
      ...env,
      settingsLinks: {
        support: 'https://example.com/checkout',
        privacy: 'http://example.com/privacy',
        terms: 'https://example.com/terms?token=data',
      },
    }),
  ).toEqual({ support: undefined, privacy: undefined, terms: undefined });
  expect(installedVersion('1.2.3', '27')).toBe('1.2.3 (27)');
  expect(installedVersion(undefined, '27')).toBeUndefined();
  expect(installedVersion('1.2.3', 'broken')).toBe('1.2.3');
});

test('serialization keeps only supported analytics scope and exact date semantics', () => {
  expect(reportExportPath(filters)).toBe(
    '/reports/export?range=today&channel=counter',
  );
  expect(
    reportExportPath({
      range: 'custom',
      channel: 'poster_row',
      from: day,
      to: end,
    }),
  ).toBe(
    '/reports/export?range=custom&channel=poster_row&from=2026-11-01&to=2026-11-02',
  );
  expect(() =>
    reportExportPath({ range: 'custom', channel: 'all', from: end, to: day }),
  ).toThrow();
});

test('saves the original CSV and derives a sanitized filename from the verified period', () => {
  expect(validateReport(validReport, disposition, filters)).toEqual({
    body: validReport,
    filename,
  });
  expect(validateReport(reportHeader, disposition, filters)).toEqual({
    body: reportHeader,
    filename,
  });
  const quoted = reportHeader + reportRow('Harbor\r\n""Outlet""');
  expect(validateReport(quoted, disposition, filters).body).toBe(quoted);
  expect(() =>
    validateReport(
      validReport,
      'attachment; filename="../../outside.csv"',
      filters,
    ),
  ).toThrow('period');
  expect(() =>
    validateReport(validReport, disposition, { ...filters, channel: 'poster' }),
  ).toThrow('selected report');
  expect(() =>
    validateReport(validReport, disposition, { range: '7d', channel: 'all' }),
  ).toThrow('selected dates');
});

test('rejects formula-like unprotected values and preserves backend-protected text', () => {
  const protectedReport = reportHeader + reportRow("'=1+1");
  expect(validateReport(protectedReport, disposition, filters).body).toBe(
    protectedReport,
  );
  expect(() =>
    validateReport(reportHeader + reportRow(' =1+1'), disposition, filters),
  ).toThrow('spreadsheet formula');
  expect(() =>
    validateReport(reportHeader + reportRow('＝1+1'), disposition, filters),
  ).toThrow('spreadsheet formula');
  expect(() =>
    validateReport('<html>Sign in</html>', disposition, filters),
  ).toThrow('unreadable');
});

test('uses the shared bearer transport and rejects a JSON response as CSV', async () => {
  const fetchFile = jest
    .fn()
    .mockResolvedValueOnce({
      status: 200,
      contentType: 'text/csv',
      contentDisposition: disposition,
      body: validReport,
    })
    .mockResolvedValueOnce({
      status: 200,
      contentType: 'application/json',
      body: '{}',
    });
  const saveFile = jest.fn();
  jest.mocked(qrFiles).mockReturnValue({
    canSaveFiles: true,
    fetchFile,
    saveFile,
    copyText: jest.fn(),
    cancelFetch: jest.fn(),
    cancelSave: jest.fn(),
  });
  const token = async () => 'mock-report-token';
  const signal = new AbortController().signal;
  await expect(getReport(filters, token, signal)).resolves.toEqual({
    body: validReport,
    filename,
  });
  expect(fetchFile).toHaveBeenCalledWith(
    'report-request',
    expect.stringMatching(
      /\/api\/v1\/reports\/export\?range=today&channel=counter$/,
    ),
    'mock-report-token',
    'text/csv',
    expect.any(Number),
    expect.any(Number),
  );
  await expect(getReport(filters, token, signal)).rejects.toThrow('unreadable');
  expect(saveFile).not.toHaveBeenCalled();
});
