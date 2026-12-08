import React from 'react';
import { Search, X } from 'lucide-react-native';
import { AppInput, type AppInputProps } from './AppInput';
import { IconButton } from './IconButton';

export type SearchInputProps = Omit<
  AppInputProps,
  'value' | 'leadingIcon' | 'trailing' | 'onChangeText'
> & {
  value: string;
  onChangeText: (value: string) => void;
};

export function SearchInput({
  value,
  onChangeText,
  ...props
}: SearchInputProps) {
  return (
    <AppInput
      placeholder="Search"
      returnKeyType="search"
      autoCapitalize="none"
      {...props}
      accessibilityLabel={props.accessibilityLabel ?? props.label ?? 'Search'}
      value={value}
      onChangeText={onChangeText}
      leadingIcon={Search}
      trailing={
        value.length > 0 && props.editable !== false ? (
          <IconButton
            icon={X}
            accessibilityLabel="Clear search"
            onPress={() => onChangeText('')}
          />
        ) : undefined
      }
    />
  );
}
