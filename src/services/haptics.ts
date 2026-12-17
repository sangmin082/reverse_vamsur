import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { save } from '../save';

const enabled = () => save.haptics && Capacitor.isNativePlatform();

export function hapticTap() {
  if (enabled()) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
}

export function hapticHeavy() {
  if (enabled()) void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
}

export function hapticResult(win: boolean) {
  if (enabled()) {
    void Haptics.notification({ type: win ? NotificationType.Success : NotificationType.Warning }).catch(() => undefined);
  }
}
