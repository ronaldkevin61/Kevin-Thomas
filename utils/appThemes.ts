import { AppDesignExperience, AppThemeId } from '../types';

export const DEFAULT_APP_THEME_ID: AppThemeId = 'forest_sage';
export const DEFAULT_DESIGN_EXPERIENCE: AppDesignExperience = 'classic';

export function resolveDesignExperience(_exp?: AppDesignExperience): AppDesignExperience {
  return 'classic';
}

export interface ClassicModeTokens {
  appBg: string;
  appSurface: string;
  appSurfaceElevated: string;
  appGlass: string;
  appGlassBorder: string;
  appPrimary: string;
  appAccent: string;
  appTintSoft: string;
  appCta: string;
  appCtaHover: string;
  appCtaFg: string;
}

export interface AppThemeDefinition {
  id: AppThemeId;
  name: string;
  badge?: string;
  tagline: string;
  swatches: [string, string, string, string, string, string];
  darkSwatches: [string, string, string, string, string, string];
  metaColorLight: string;
  metaColorDark: string;
  scale: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  brandScale: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
    950: string;
  };
  lightVars: ClassicModeTokens;
  darkVars: ClassicModeTokens;
}

export const CLASSIC_VELAZA_THEME: AppThemeDefinition = {
  id: 'forest_sage',
  name: 'Velaza Forest Green & Warm Beige',
  badge: 'Classic Velaza',
  tagline:
    'Signature sanctuary design with warm cream parchment, crisp white cards, deep forest green accents, and high-contrast dark mode',
  swatches: ['#1F3B34', '#8FA391', '#F4F1E8', '#E8E4D8', '#2F5248', '#152924'],
  darkSwatches: ['#34D399', '#8FA391', '#000000', '#171717', '#059669', '#FFFFFF'],
  metaColorLight: '#1F3B34',
  metaColorDark: '#000000',
  scale: {
    50: '244 241 232',
    100: '232 228 216',
    200: '197 204 202',
    300: '163 182 176',
    400: '143 163 145',
    500: '90 107 101',
    600: '61 84 78',
    700: '47 82 72',
    800: '31 59 52',
    900: '21 41 36',
  },
  brandScale: {
    50: '236 253 245',
    100: '209 250 229',
    200: '167 243 208',
    300: '110 231 183',
    400: '52 211 153',
    500: '16 185 129',
    600: '5 150 105',
    700: '4 120 87',
    800: '6 95 70',
    900: '6 78 59',
    950: '2 44 34',
  },
  lightVars: {
    appBg: '#F4F1E8',
    appSurface: '#FFFFFF',
    appSurfaceElevated: '#FAF8F3',
    appGlass: 'rgba(255, 255, 255, 0.86)',
    appGlassBorder: 'rgba(31, 59, 52, 0.14)',
    appPrimary: '#1F3B34',
    appAccent: '#8FA391',
    appTintSoft: 'rgba(143, 163, 145, 0.16)',
    appCta: '#1F3B34',
    appCtaHover: '#152924',
    appCtaFg: '#FFFFFF',
  },
  darkVars: {
    appBg: '#000000',
    appSurface: '#0a0a0a',
    appSurfaceElevated: '#171717',
    appGlass: 'rgba(10, 10, 10, 0.86)',
    appGlassBorder: 'rgba(38, 38, 38, 0.9)',
    appPrimary: '#34D399',
    appAccent: '#8FA391',
    appTintSoft: 'rgba(52, 211, 153, 0.14)',
    appCta: '#059669',
    appCtaHover: '#10B981',
    appCtaFg: '#FFFFFF',
  },
};

export const APP_THEMES: AppThemeDefinition[] = [CLASSIC_VELAZA_THEME];

export function resolveAppThemeId(_themeId?: AppThemeId): AppThemeId {
  return DEFAULT_APP_THEME_ID;
}

export function getAppThemeDefinition(_themeId?: AppThemeId): AppThemeDefinition {
  return CLASSIC_VELAZA_THEME;
}

export function applyAppTheme(
  _themeId: AppThemeId | undefined,
  darkMode: boolean,
  _designExperience?: AppDesignExperience
): void {
  if (typeof document === 'undefined') return;
  const def = CLASSIC_VELAZA_THEME;
  const root = document.documentElement;
  root.removeAttribute('data-design-system');
  root.removeAttribute('data-astryx-mode');
  root.setAttribute('data-app-theme', def.id);
  root.classList.toggle('dark', Boolean(darkMode));

  Object.entries(def.scale).forEach(([step, value]) => {
    root.style.setProperty(`--velaza-${step}`, value);
  });

  Object.entries(def.brandScale).forEach(([step, value]) => {
    root.style.setProperty(`--brand-${step}`, value);
  });

  const modeVars = darkMode ? def.darkVars : def.lightVars;
  root.style.setProperty('--app-bg', modeVars.appBg);
  root.style.setProperty('--app-surface', modeVars.appSurface);
  root.style.setProperty('--app-surface-elevated', modeVars.appSurfaceElevated);
  root.style.setProperty('--app-glass', modeVars.appGlass);
  root.style.setProperty('--app-glass-border', modeVars.appGlassBorder);
  root.style.setProperty('--app-primary', modeVars.appPrimary);
  root.style.setProperty('--app-accent', modeVars.appAccent);
  root.style.setProperty('--app-tint-soft', modeVars.appTintSoft);
  root.style.setProperty('--app-cta', modeVars.appCta);
  root.style.setProperty('--app-cta-hover', modeVars.appCtaHover);
  root.style.setProperty('--app-cta-fg', modeVars.appCtaFg);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', darkMode ? def.metaColorDark : def.metaColorLight);
  }
}
