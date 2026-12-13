import { capitalise } from '../wardrobe/clothing'
import { FELT, type WornOutfit } from './learning'

interface Props {
  outfit: WornOutfit
  disabled: boolean
  onRate: (feedback: Partial<Pick<WornOutfit, 'felt' | 'rating'>>) => void
}

const RATINGS = ['Not again', 'Not keen', 'Fine', 'Good', 'Love it']

/** Each answer saves straight away. Pressing the chosen answer again clears it. */
export function Feedback({ outfit, disabled, onRate }: Props) {
  return (
    <div className="feedback">
      <fieldset disabled={disabled}>
        <legend>How did it feel?</legend>
        {FELT.map((felt) => (
          <button
            key={felt}
            type="button"
            className="choice"
            aria-pressed={outfit.felt === felt}
            onClick={() => onRate({ felt: outfit.felt === felt ? null : felt })}
          >
            {capitalise(felt)}
          </button>
        ))}
      </fieldset>
      <fieldset disabled={disabled}>
        <legend>Did you like it?</legend>
        {RATINGS.map((label, i) => (
          <button
            key={label}
            type="button"
            className="choice"
            aria-pressed={outfit.rating === i + 1}
            onClick={() => onRate({ rating: outfit.rating === i + 1 ? null : i + 1 })}
          >
            {label}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
