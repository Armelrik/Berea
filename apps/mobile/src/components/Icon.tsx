import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

type FeatherName = ComponentProps<typeof Feather>['name'];
type IonName = ComponentProps<typeof Ionicons>['name'];

/** Icônes de modules : un seul endroit pour garantir la cohérence Web / mobile. */
const MODULE_ICONS = {
  home: ['ion', 'home-outline'],
  'home-filled': ['ion', 'home'],
  bible: ['ion', 'book-outline'],
  meditation: ['ion', 'leaf-outline'],
  assistant: ['ion', 'sparkles-outline'],
  studies: ['ion', 'layers-outline'],
  community: ['ion', 'people-outline'],
  journal: ['ion', 'journal-outline'],
} as const satisfies Record<string, ['ion', IonName]>;

export type ModuleIconName = keyof typeof MODULE_ICONS;
export type IconName = ModuleIconName | FeatherName;

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  if (name in MODULE_ICONS) {
    const [, ion] = MODULE_ICONS[name as ModuleIconName];
    return <Ionicons name={ion} size={size} color={color} />;
  }
  return <Feather name={name as FeatherName} size={size} color={color} />;
}
