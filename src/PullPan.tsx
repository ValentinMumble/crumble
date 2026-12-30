import {useEffect, useRef, useState} from 'react';
import {haptic} from './haptic';
import {Pan, SERVE_AFTER_MS, wantsCalm} from './Pan';
import {useText} from './text';

/** How far the page comes down before letting go tosses the pan: `--pull` is 1 there. */
const FAR_ENOUGH = 96;
/** The page follows the finger at this pace, then hardly at all once it is far enough. */
const PACE = 0.6;
const PACE_AFTER = 0.12;
/** A finger moves this much before it is a pull, or a swipe through the tags. */
const SLOP = 8;
/** The page goes back up once the pan has flicked, and the last ingredient is gone by the end. */
const FLICK_MS = 240;
const TOSS_MS = 1100;

type Phase = 'pull' | 'ready' | 'toss';

/** Opened from the home screen: a browser has its own pull, which loads the page again. */
const isHomeScreenApp = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  true === (navigator as Navigator & {standalone?: boolean}).standalone;

/**
 * Pull the page down from its top: the frying pan slides in and heats up, and letting go throws its ingredients over
 * the next dishes. The styles follow `--pull` on the document, from 0 to a bit over 1.
 */
export function PullPan({onPick}: {onPick: () => void}) {
  const text = useText();
  const [phase, setPhase] = useState<Phase>('pull');
  // The touch listeners are added once, and still call the latest one.
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  useEffect(() => {
    if (!isHomeScreenApp()) return;
    const page = document.documentElement;
    const timers: number[] = [];
    let start: {x: number; y: number} | null = null;
    let isPull = false;
    let isReady = false;
    let isBusy = false;

    const show = (pull: number) => page.style.setProperty('--pull', pull.toFixed(3));
    const later = (work: () => void, wait: number) => timers.push(window.setTimeout(work, wait));

    const toss = () => {
      haptic();
      if (wantsCalm()) {
        show(0);
        return pick.current();
      }
      isBusy = true;
      setPhase('toss');
      show(1);
      later(() => show(0), FLICK_MS);
      later(() => pick.current(), SERVE_AFTER_MS);
      later(() => {
        isBusy = false;
        setPhase('pull');
      }, TOSS_MS);
    };

    const onStart = ({touches: [touch, second]}: TouchEvent) => {
      start = isBusy || second || window.scrollY > 0 ? null : {x: touch.clientX, y: touch.clientY};
      isPull = false;
      isReady = false;
    };
    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const [touch] = event.touches;
      const down = touch.clientY - start.y;
      if (!isPull) {
        const across = Math.abs(touch.clientX - start.x);
        if (Math.max(Math.abs(down), across) < SLOP) return;
        if (down < across || window.scrollY > 0) {
          start = null;
          return;
        }
        isPull = true;
        setPhase('pull');
        page.classList.add('is-pulling');
      }
      // The page must not scroll too when the finger goes back up.
      if (event.cancelable) event.preventDefault();
      const pulled = Math.max(0, down - SLOP) * PACE;
      show((pulled <= FAR_ENOUGH ? pulled : FAR_ENOUGH + (pulled - FAR_ENOUGH) * PACE_AFTER) / FAR_ENOUGH);
      if (isReady === pulled >= FAR_ENOUGH) return;
      isReady = !isReady;
      setPhase(isReady ? 'ready' : 'pull');
      if (isReady) haptic();
    };
    const onEnd = ({type}: TouchEvent) => {
      if (!start || !isPull) return;
      start = null;
      page.classList.remove('is-pulling');
      if (isReady && 'touchend' === type) toss();
      else show(0);
    };

    page.classList.add('has-pull');
    window.addEventListener('touchstart', onStart, {passive: true});
    window.addEventListener('touchmove', onMove, {passive: false});
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);

    return () => {
      timers.forEach(timer => clearTimeout(timer));
      page.classList.remove('has-pull', 'is-pulling');
      page.style.removeProperty('--pull');
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  // Not for a screen reader: "Pick again" does the same.
  return (
    <div className={`pull ${phase}`} aria-hidden="true">
      <Pan isTossed={'toss' === phase} />
      <p>{'pull' === phase ? text.pullToPick : text.letGoToPick}</p>
    </div>
  );
}
