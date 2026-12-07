import type { VerseRef } from '@berea/shared';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { usePassage } from '@/lib/bible';

/** Texte d'un passage biblique, chargé depuis l'API ou le cache de l'appareil. */
export function PassageText({
  r,
  style,
  numberOfLines,
  transform,
  quoted,
}: {
  r: VerseRef;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Transformation d'affichage (ex. masquage progressif pour la mémorisation). */
  transform?: (text: string) => string;
  quoted?: boolean;
}) {
  const { text, status } = usePassage(r);
  const shown = text ? (transform ? transform(text) : text) : status === 'loading' ? '…' : 'Texte indisponible hors connexion.';
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {quoted && text ? `« ${shown} »` : shown}
    </Text>
  );
}
