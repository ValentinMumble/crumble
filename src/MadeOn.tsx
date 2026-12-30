import {useState} from 'react';
import {eveningBefore} from './dishes';
import {dayText} from './format';
import {useText} from './text';

type Props = {evening: string; madeOn: string[]; busy: boolean; onMade: (day: string, made: boolean) => void};

/** The evenings a dish was made: tonight and yesterday to tap on and off, any other from the calendar. */
export function MadeOn({evening, madeOn, busy, onMade}: Props) {
  const text = useText();
  const [picked, setPicked] = useState('');
  const yesterday = eveningBefore(evening);
  const quick = [
    {day: evening, label: text.tabs.tonight},
    {day: yesterday, label: text.yesterday},
  ];
  const before = madeOn.filter(day => day !== evening && day !== yesterday).reverse();

  return (
    <section className="made-on">
      <h2>{text.madeIt}</h2>
      <div className="days">
        {quick.map(({day, label}) => (
          <button
            key={day}
            className="day"
            aria-pressed={madeOn.includes(day)}
            disabled={busy}
            onClick={() => onMade(day, !madeOn.includes(day))}
          >
            {label}
          </button>
        ))}
        {/* A date field writes its day the way the browser's language does (12/29/2026): it is there to open the
            calendar, unseen. Digits typed would follow that order too, so they are left out. */}
        <label className="day">
          <input
            type="date"
            max={evening}
            value={picked}
            onChange={event => setPicked(event.target.value)}
            onClick={event => event.currentTarget.showPicker?.()}
            onKeyDown={event => /^\d$/.test(event.key) && event.preventDefault()}
          />
          {picked ? dayText(picked) : text.anotherDay}
        </label>
      </div>
      {picked && (
        <button
          className="button"
          disabled={busy}
          onClick={() => {
            onMade(picked, true);
            setPicked('');
          }}
        >
          {text.addDay(dayText(picked))}
        </button>
      )}
      {before.length > 0 && (
        <ul className="past">
          {before.map(day => (
            <li key={day}>
              {dayText(day)}
              <button aria-label={`${text.remove} ${dayText(day)}`} disabled={busy} onClick={() => onMade(day, false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
