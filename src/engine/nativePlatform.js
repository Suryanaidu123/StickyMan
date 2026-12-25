// Native Android (Capacitor) platform bridge — safely no-ops on Website & Windows Electron.
import { Capacitor } from '@capacitor/core';

export function isAndroidApp() {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function initNativeAndroidUI() {
  if (!isAndroidApp()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#050712' });
  } catch {
    // ignore if unavailable
  }
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide();
  } catch {
    // ignore
  }
}

export async function bindAndroidLifecycle({ onPause, onResume }) {
  if (!isAndroidApp()) return () => {};
  try {
    const { App } = await import('@capacitor/app');
    const listener = await App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) onResume?.();
      else onPause?.();
    });
    return () => {
      listener.remove().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

export async function requestShowKeyboard() {
  if (!isAndroidApp()) return;
  try {
    const { Keyboard } = await import('@capacitor/keyboard');
    await Keyboard.show();
  } catch {
    // ignore
  }
}

