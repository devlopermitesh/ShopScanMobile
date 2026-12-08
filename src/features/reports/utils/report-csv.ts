import {
  analyticsDateRangeSchema,
  type AnalyticsFilters,
} from '@/features/analytics/schemas/analytics-filters.schema';
import { calendarDays } from '@/features/analytics/utils/calendar';

export const reportHeader =
  '"From (IST)","To (IST)","Store","Channel","Raw hits","Estimated human scans","Previous human scans","Change %"\r\n';
export const reportMediaType = 'text/csv';
export const reportMaxBytes = 4 * 1024 * 1024;

const presetDays = { today: 1, '7d': 7, '30d': 30 };

export class ReportFormatError extends Error {}

function reportPeriod(
  disposition: string | null | undefined,
  filters: AnalyticsFilters,
) {
  const match =
    /^attachment;\s*filename="storescan-report-(\d{4}-\d{2}-\d{2})-to-(\d{4}-\d{2}-\d{2})\.csv"$/i.exec(
      disposition ?? '',
    );
  const period = analyticsDateRangeSchema.safeParse({
    range: 'custom',
    from: match?.[1],
    to: match?.[2],
  });
  if (!period.success || period.data.range !== 'custom')
    throw new ReportFormatError('The report period could not be verified.');
  const { from, to } = period.data;
  const matches =
    filters.range === 'custom'
      ? from === filters.from && to === filters.to
      : calendarDays(from, to) === presetDays[filters.range];
  if (!matches)
    throw new ReportFormatError('The report did not match the selected dates.');
  return { from, to };
}

export function validateReport(
  body: string,
  disposition: string | null | undefined,
  filters: AnalyticsFilters,
) {
  const { from, to } = reportPeriod(disposition, filters);
  if (!body.startsWith(reportHeader) || body.length > reportMaxBytes) {
    throw new ReportFormatError(
      'The server returned an unreadable CSV report.',
    );
  }
  const row =
    /"(\d{4}-\d{2}-\d{2})","(\d{4}-\d{2}-\d{2})","((?:""|[^"])*)","([a-z][a-z0-9_]{0,39})","\d+","\d+","\d+","-?\d+(?:\.\d+)?"\r\n/y;
  let offset = reportHeader.length;
  while (offset < body.length) {
    row.lastIndex = offset;
    const match = row.exec(body);
    if (
      !match ||
      match[1] !== from ||
      match[2] !== to ||
      (filters.channel !== 'all' && match[4] !== filters.channel)
    ) {
      throw new ReportFormatError(
        'The CSV rows did not match the selected report.',
      );
    }
    const leading = match[3].normalize('NFKC').replace(/^[\s\p{Cf}]+/u, '');
    if (/^[=+@-]/.test(leading)) {
      throw new ReportFormatError(
        'This report contains a store name that could be interpreted as a spreadsheet formula.',
      );
    }
    offset = row.lastIndex;
  }
  return { body, filename: `storescan-report-${from}-to-${to}.csv` };
}
