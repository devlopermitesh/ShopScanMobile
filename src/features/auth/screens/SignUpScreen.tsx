import React from 'react';
import { AuthEntry } from '../components/AuthEntry';

type Props = {
  busy: boolean;
  error: boolean;
  onSignUp: () => void;
  onSignIn: () => void;
};

export function SignUpScreen({ onSignUp, onSignIn, ...status }: Props) {
  return (
    <AuthEntry
      {...status}
      title="Create your account"
      description="Register with Clerk and follow the verification steps for your account."
      action="Continue to sign up"
      switchAction="Back to sign in"
      onContinue={onSignUp}
      onSwitch={onSignIn}
    />
  );
}
