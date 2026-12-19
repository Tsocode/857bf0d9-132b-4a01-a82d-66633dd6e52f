export type ThemeName = 'dark' | 'light';

export type ThemeColors = {
  name: ThemeName;
  background: string;
  surface: string;
  elevatedSurface: string;
  primaryAccent: string;
  secondaryMint: string;
  paleMint: string;
  primaryButtonText: string;
  primaryText: string;
  secondaryText: string;
  inactiveIcons: string;
  border: string;
  previewTiles: string;
  previewTileText: string;
  purpleAccent: string;
  lightPurple: string;
  purpleIconBackground: string;
  streakAccent: string;
  error: string;
  dailyChallengeBackground: string;
  bottomNavigation: string;
  tileBackground: string;
  tileBorder: string;
  selectedTile: string;
  selectedTileText: string;
  rewardAccent: string;
  easyAccent: string;
  easyIllustration: string;
  mediumAccent: string;
  mediumIllustration: string;
  hardAccent: string;
  hardIllustration: string;
  victorySurface: string;
  victoryIconSurface: string;
  failureSurface: string;
  failureIconSurface: string;
  inactiveStar: string;
  selectedSurface: string;
  destructiveAccent: string;
};

export const darkTheme: ThemeColors = {
  name: 'dark',
  background: '#0B1120',
  surface: '#151F31',
  elevatedSurface: '#182235',
  primaryAccent: '#34D399',
  secondaryMint: '#6EE7B7',
  paleMint: '#A7F3D0',
  primaryButtonText: '#052E23',
  primaryText: '#F8FAFC',
  secondaryText: '#94A3B8',
  inactiveIcons: '#64748B',
  border: '#29364B',
  previewTiles: '#243247',
  previewTileText: '#CBD5E1',
  purpleAccent: '#A78BFA',
  lightPurple: '#C4B5FD',
  purpleIconBackground: '#292443',
  streakAccent: '#FBBF24',
  error: '#FB7185',
  dailyChallengeBackground: '#153C36',
  bottomNavigation: '#101827',
  tileBackground: '#243247',
  tileBorder: '#334155',
  selectedTile: '#34D399',
  selectedTileText: '#052E23',
  rewardAccent: '#FBBF24',
  easyAccent: '#34D399',
  easyIllustration: '#153C36',
  mediumAccent: '#FBBF24',
  mediumIllustration: '#3B3020',
  hardAccent: '#A78BFA',
  hardIllustration: '#292443',
  victorySurface: '#153C36',
  victoryIconSurface: '#1B4A3E',
  failureSurface: '#3B3020',
  failureIconSurface: '#4A3820',
  inactiveStar: '#243247',
  selectedSurface: '#153C36',
  destructiveAccent: '#FB7185',
};

export const lightTheme: ThemeColors = {
  name: 'light',
  background: '#F4F7F8',
  surface: '#FFFFFF',
  elevatedSurface: '#EEF3F5',
  primaryAccent: '#047857',
  secondaryMint: '#047857',
  paleMint: '#A7F3D0',
  primaryButtonText: '#FFFFFF',
  primaryText: '#0F172A',
  secondaryText: '#475569',
  inactiveIcons: '#64748B',
  border: '#DCE4EA',
  previewTiles: '#E2E8F0',
  previewTileText: '#1E293B',
  purpleAccent: '#6D28D9',
  lightPurple: '#8B5CF6',
  purpleIconBackground: '#EDE9FE',
  streakAccent: '#B45309',
  error: '#BE123C',
  dailyChallengeBackground: '#D1FAE5',
  bottomNavigation: '#FFFFFF',
  tileBackground: '#E2E8F0',
  tileBorder: '#CBD5E1',
  selectedTile: '#047857',
  selectedTileText: '#FFFFFF',
  rewardAccent: '#B45309',
  easyAccent: '#047857',
  easyIllustration: '#D1FAE5',
  mediumAccent: '#B45309',
  mediumIllustration: '#FEF3C7',
  hardAccent: '#6D28D9',
  hardIllustration: '#EDE9FE',
  victorySurface: '#D1FAE5',
  victoryIconSurface: '#A7F3D0',
  failureSurface: '#FEF3C7',
  failureIconSurface: '#FDE68A',
  inactiveStar: '#CBD5E1',
  selectedSurface: '#D1FAE5',
  destructiveAccent: '#BE123C',
};

export const blastDarkTheme: ThemeColors = {
  ...darkTheme,
  background: '#0B1120',
  surface: '#1C1940',
  elevatedSurface: '#282151',
  primaryAccent: '#FBBF24',
  secondaryMint: '#FDE68A',
  paleMint: '#FFF3B0',
  primaryButtonText: '#281600',
  primaryText: '#FFFFFF',
  secondaryText: '#CBD5E1',
  border: '#493E78',
  purpleAccent: '#C4B5FD',
  lightPurple: '#E9D5FF',
  purpleIconBackground: '#43316D',
  dailyChallengeBackground: '#493078',
  bottomNavigation: '#15112B',
  tileBackground: '#5B21B6',
  tileBorder: '#A78BFA',
  selectedTile: '#FBBF24',
  selectedTileText: '#281600',
  selectedSurface: '#4C3574',
};

export const blastLightTheme: ThemeColors = {
  ...lightTheme,
  background: '#F7F2FF',
  surface: '#FFFFFF',
  elevatedSurface: '#EDE4FF',
  primaryAccent: '#6D28D9',
  secondaryMint: '#6D28D9',
  primaryButtonText: '#FFFFFF',
  border: '#D5C5EE',
  purpleIconBackground: '#E9D5FF',
  dailyChallengeBackground: '#EDE4FF',
  bottomNavigation: '#FFFFFF',
  tileBackground: '#6D28D9',
  tileBorder: '#5B21B6',
  selectedTile: '#6D28D9',
  selectedTileText: '#FFFFFF',
  selectedSurface: '#E9D5FF',
};
