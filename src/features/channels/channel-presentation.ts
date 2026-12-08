import {
  Globe,
  Camera,
  Link,
  MessageCircle,
  Star,
  Store,
  ThumbsUp,
  Video,
} from 'lucide-react-native';
import type { ChannelOption } from '@/components/analytics/channels';

const icons = new Map([
  ['instagram', Camera],
  ['facebook', ThumbsUp],
  ['google', Star],
  ['star', Star],
  ['globe', Globe],
  ['website', Globe],
  ['message', MessageCircle],
  ['whatsapp', MessageCircle],
  ['store', Store],
  ['video', Video],
  ['link', Link],
]);

export function channelPresentation(
  input: { key: string; name?: string; accent?: string; icon?: string },
  fallbackColor: string,
): ChannelOption {
  const { key, name, accent, icon } = input;
  return {
    id: key,
    label: name ?? key.replace(/_/g, ' '),
    color: accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : fallbackColor,
    icon: icon ? icons.get(icon.toLowerCase()) ?? Link : Link,
  };
}
