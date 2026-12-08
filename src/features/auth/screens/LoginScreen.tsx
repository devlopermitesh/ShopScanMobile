import React from 'react';
import { AuthEntry } from '../components/AuthEntry';

type Props = {
  busy: boolean;
  error: boolean;
  onSignIn: () => void;
  onSignUp: () => void;
};

export function LoginScreen({ onSignIn, onSignUp, ...status }: Props) {
  return (
    <AuthEntry
      {...status}
      title="Sign in to StoreScan"
      description="Use your StoreScan account to access your business workspace."
      action="Sign in"
      switchAction="Create an account"
      onContinue={onSignIn}
      onSwitch={onSignUp}
    />
  );
}
