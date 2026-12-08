import type { LucideIcon } from 'lucide-react-native';

export type ChannelColor = { id: string; label: string; color: string };
export type ChannelOption = ChannelColor & { icon?: LucideIcon };
