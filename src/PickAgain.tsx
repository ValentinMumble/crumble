import {useState, type CSSProperties, type ReactNode} from 'react';
import {useText} from './text';

/** The new dishes land while the ingredients are in the air. */
const SERVE_AFTER_MS = 430;

/** An ingredient peeking out of the pan: where it sits, then how far up, aside and around it jumps. */
type Ingredient = {x: number; up: number; aside: number; turn: number; wait: number; shape: ReactNode};

const INGREDIENTS: Ingredient[] = [
  {
    x: 11,
    up: -118,
    aside: -58,
    turn: -180,
    wait: 40,
    shape: (
      <>
        <path fill="#5fd68b" d="M-3.5-6-1.5-10 0-7 2-10.5 3.5-6z" />
        <path fill="#ff9a3d" d="M-4-6h8L0 8z" />
      </>
    ),
  },
  {
    x: 35,
    up: -126,
    aside: 62,
    turn: 180,
    wait: 30,
    shape: <path fill="#ffd23f" d="M-8-5.5 0-2l8-3.5v11L0 2l-8 3.5z" />,
  },
  {
    x: 17.5,
    up: -168,
    aside: -22,
    turn: 180,
    wait: 0,
    shape: (
      <>
        <path fill="#ffffff" d="M-2.5 0h5v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2z" />
        <path fill="#fff0d2" d="M-7.5 1a7.5 7 0 0 1 15 0z" />
      </>
    ),
  },
  {
    x: 29.5,
    up: -176,
    aside: 30,
    turn: -180,
    wait: 20,
    shape: (
      <>
        <path fill="#62b6ff" d="M5 0l6-4.5v9z" />
        <ellipse fill="#62b6ff" rx="7.5" ry="5" />
        <circle fill="#14151b" stroke="none" cx="-3.5" cy="-1" r="1.1" />
      </>
    ),
  },
  {
    x: 23.5,
    up: -138,
    aside: 4,
    turn: 180,
    wait: 60,
    shape: (
      <>
        <circle fill="#ff5a47" r="6.5" />
        <path fill="#5fd68b" d="M-3.5-6.5 0-8.5l3.5 2L0-4z" />
      </>
    ),
  },
];

/** "Pick again", with a frying pan that tosses its ingredients over the dishes while the next ones land. */
export function PickAgain({onPick}: {onPick: () => void}) {
  const text = useText();
  const [tosses, setTosses] = useState(0);

  const toss = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onPick();
    setTosses(current => current + 1);
    setTimeout(onPick, SERVE_AFTER_MS);
  };

  return (
    <button className="button plain pick" onClick={toss}>
      {/* A new key starts the toss over, even in the middle of one. */}
      <svg key={tosses} className={`pan${tosses ? ' tossed' : ''}`} viewBox="0 0 64 40" aria-hidden="true">
        {INGREDIENTS.map(({x, up, aside, turn, wait, shape}) => (
          <g key={x} transform={`translate(${x} 17)`}>
            <g
              className="ingredient"
              style={
                {
                  '--up': `${up}px`,
                  '--aside': `${aside}px`,
                  '--turn': `${turn}deg`,
                  animationDelay: `${wait}ms`,
                } as CSSProperties
              }
            >
              {shape}
            </g>
          </g>
        ))}
        <g className="pan-body">
          <path className="handle" d="M44 23 61 16.5" />
          <path fill="#aeb5c8" d="M4 23h39l-4.4 6.8a7 7 0 0 1-5.9 3.2H14.3a7 7 0 0 1-5.9-3.2z" />
          <rect fill="#dfe3ee" x="1" y="20.5" width="45" height="5" rx="2.5" />
        </g>
      </svg>
      {text.pickAgain}
    </button>
  );
}
