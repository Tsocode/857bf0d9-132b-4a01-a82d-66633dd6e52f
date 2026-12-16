# Home screen

The Phase 1 Sumora home screen uses the centralized dark and light theme tokens in `src/theme`.

## Appearance

- Dark is the initial theme.
- The 390 dp reference layout uses 24 dp horizontal padding and a 342 dp content width.
- Content is capped at 520 dp and remains horizontally centered on tablets.
- The header, hero, daily challenge card, practice card, progress section, and custom bottom navigation follow the supplied visual specification.
- The puzzle preview is programmatically rendered and contains exactly 12 tiles.
- The selected path connects the 4 at row 1, column 2, the 3 at row 2, column 2, and the 5 at row 2, column 3.

## Behavior

- Statistics are initialized to zero and stored with AsyncStorage.
- Settings opens `app/settings.tsx` and supports dark/light appearance selection.
- Daily challenge and practice open honest development placeholders.
- Home, Daily, and Stats use the custom Expo Router tab layout.
- The layout supports safe-area insets and 65 dp navigation plus the bottom inset.

## Testing

- Run `npm run typecheck`.
- Run `npm run check`.
- Run `npm start`, scan the Expo QR code with your iPhone camera, and open in Expo Go.
- Verify 320, 375, 390, and 430 dp widths, both themes, and safe-area behavior.
