let hiddenSwitch: HTMLLabelElement | undefined;

/**
 * A small tap in the hand. Android has the Vibration API. Safari does not, but a `switch` checkbox flipped through its
 * label taps by itself from iOS 18, until Apple closed that to scripts (reported from iOS 26.5): nothing happens then.
 */
export function haptic(): void {
  if ('vibrate' in navigator) return void navigator.vibrate(10);
  if (!('switch' in HTMLInputElement.prototype)) return;

  if (!hiddenSwitch) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    hiddenSwitch = document.createElement('label');
    hiddenSwitch.className = 'hidden-switch';
    hiddenSwitch.ariaHidden = 'true';
    hiddenSwitch.append(input);
    document.body.append(hiddenSwitch);
  }
  hiddenSwitch.click();
}
