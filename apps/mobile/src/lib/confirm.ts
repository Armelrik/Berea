import { Alert, Platform } from 'react-native';

/** Confirmation avant suppression (Alert natif, window.confirm sur le web). */
export function confirmDelete(onConfirm: () => void, message = 'Cette action est définitive.') {
  if (Platform.OS === 'web') {
    if (window.confirm(`Supprimer ? ${message}`)) onConfirm();
    return;
  }
  Alert.alert('Supprimer ?', message, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Supprimer', style: 'destructive', onPress: onConfirm },
  ]);
}
