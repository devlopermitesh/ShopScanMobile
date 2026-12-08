import React from 'react';
import { CircleAlert } from 'lucide-react-native';
import { EmptyState } from './EmptyState';

export type ErrorStateProps = {
  title?: string;
  description?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
}: ErrorStateProps) {
  return (
    <EmptyState
      title={title}
      description={description}
      tone="danger"
      icon={CircleAlert}
      action={onRetry ? { label: 'Try again', onPress: onRetry } : undefined}
    />
  );
}
