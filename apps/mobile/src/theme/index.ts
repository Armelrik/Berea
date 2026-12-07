import { Platform } from 'react-native';

/** Palette BEREA — cahier des charges §4.1. */
export const colors = {
  navy: '#0B2850', // navigation, zones de contraste
  navyDeep: '#071C3A',
  primary: '#1769B0', // actions
  primaryDark: '#0F4F8A',
  sky: '#8CCBFA', // accents
  skySoft: '#CFE7FB',
  background: '#EAF4FD',
  surface: '#FFFFFF',
  surfaceAlt: '#F4F9FE',
  gold: '#D6A64B', // accent éditorial ponctuel
  goldSoft: '#F7EBD2',
  ink: '#172B4D', // texte principal
  inkSoft: '#4A5B78',
  muted: '#7B8AA3',
  border: '#D5E4F3',
  success: '#2E9D5B',
  danger: '#C8463D',
  highlight: {
    yellow: '#FBEFA3',
    blue: '#CDE6FB',
    green: '#D3F0D9',
    rose: '#F9D9DE',
  },
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' }),
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }),
};

export const shadow = Platform.select({
  web: { boxShadow: '0 6px 18px rgba(11, 40, 80, 0.10)' } as object,
  default: {
    shadowColor: '#0B2850',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});

/** Largeur maximale du contenu (web / tablette). */
export const MAX_WIDTH = 920;
