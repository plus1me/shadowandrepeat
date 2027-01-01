import { Alert as RNAlert } from 'react-native';

// Phone: the system's own dialogs. The web version (dialogs.web.tsx) draws them inside the app.

export type DialogButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

export const Alert = {
  alert(title: string, message?: string, buttons?: DialogButton[]) {
    RNAlert.alert(title, message, buttons);
  },
};

/** Renders nothing on the phone. */
export function DialogHost() {
  return null;
}
