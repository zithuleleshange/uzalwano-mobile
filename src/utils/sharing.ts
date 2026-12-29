import { Platform, Share } from 'react-native';

export async function shareText(title: string, message: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title, text: message });
      return;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(message);
      return;
    }
    throw new Error('Sharing is not supported by this browser.');
  }

  await Share.share({ message, title });
}
