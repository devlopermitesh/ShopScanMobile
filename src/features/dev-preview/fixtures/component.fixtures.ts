import { Users, Globe, Camera, Star } from 'lucide-react-native';
import type { ChannelOption } from '@/components/analytics/channels';
import type {
  ChartPoint,
  ChartSeries,
  ChartSlice,
} from '@/components/charts/chart.types';
import { channelColors } from '@/theme';

export const fixtureChannels: readonly ChannelOption[] = [
  {
    id: 'ig',
    label: 'Instagram',
    color: channelColors.instagram,
    icon: Camera,
  },
  {
    id: 'fb',
    label: 'Facebook',
    color: channelColors.facebook,
    icon: Users,
  },
  {
    id: 'reviews',
    label: 'Google reviews',
    color: channelColors.googleReview,
    icon: Star,
  },
  { id: 'web', label: 'Website', color: channelColors.website, icon: Globe },
];

export const fixtureTrend: readonly ChartPoint[] = [
  { id: 'mon', label: 'Mon', value: 0 },
  { id: 'tue', label: 'Tue', value: 27 },
  { id: 'wed', label: 'Wed', value: 43 },
  { id: 'thu', label: 'Thu', value: null },
  { id: 'fri', label: 'Fri', value: 38 },
  { id: 'sat', label: 'Sat', value: 52 },
  { id: 'sun', label: 'Sun', value: 46 },
];

export const fixtureSeries: readonly ChartSeries[] = [
  {
    ...fixtureChannels[0],
    values: { mon: 8, tue: 15, wed: 32, thu: null, fri: 18, sat: 28, sun: 22 },
  },
  {
    ...fixtureChannels[3],
    values: { mon: 12, tue: 21, wed: 14, thu: 28, fri: 31, sat: 23, sun: 26 },
  },
];

export const fixtureDistribution: readonly ChartSlice[] = fixtureChannels.map(
  (item, index) => ({
    ...item,
    value: [42, 26, 0, 32][index],
  }),
);
