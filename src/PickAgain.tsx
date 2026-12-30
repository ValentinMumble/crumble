import {useState} from 'react';
import {Pan, SERVE_AFTER_MS, wantsCalm} from './Pan';
import {useText} from './text';

/** "Pick again", with a frying pan that tosses its ingredients over the dishes while the next ones land. */
export function PickAgain({onPick}: {onPick: () => void}) {
  const text = useText();
  const [tosses, setTosses] = useState(0);

  const toss = () => {
    if (wantsCalm()) return onPick();
    setTosses(current => current + 1);
    setTimeout(onPick, SERVE_AFTER_MS);
  };

  return (
    <button className="button plain pick" onClick={toss}>
      {/* A new key starts the toss over, even in the middle of one. */}
      <Pan key={tosses} isTossed={tosses > 0} />
      {text.pickAgain}
    </button>
  );
}
