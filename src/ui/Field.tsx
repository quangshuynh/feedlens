import { useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cx } from './cx';
import s from './Field.module.css';

interface FieldProps {
  label: string;
  /** Sits opposite the label, for example a character count. */
  aside?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: (ids: {
    id: string;
    'aria-describedby': string | undefined;
    'aria-invalid': boolean | undefined;
  }) => ReactNode;
}

export function Field({ label, aside, hint, error, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={cx(s.field, className)}>
      <div className={s.head}>
        <label htmlFor={id}>{label}</label>
        {aside && <span className={s.aside}>{aside}</span>}
      </div>
      {children({
        id,
        'aria-describedby': note ? noteId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {note && (
        // An error is a new element, because screen readers only announce alerts that appear.
        <p
          key={error ? 'error' : 'hint'}
          id={noteId}
          role={error ? 'alert' : undefined}
          className={cx(s.note, error && s.error)}
        >
          {note}
        </p>
      )}
    </div>
  );
}

/** Hebrew and Arabic are typed from right to left, whatever language the interface speaks. */
export function TextInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type="text"
      dir="auto"
      autoComplete="off"
      className={cx(s.input, className)}
      {...props}
    />
  );
}

export function TextArea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea dir="auto" className={cx(s.input, s.area, className)} {...props} />;
}

export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cx(s.input, s.select, className)} {...props} />;
}

/** How long a pause in typing lasts before text that cannot be read counts as a mistake. */
const PATIENCE_MS = 600;

interface ParsedFieldProps<T> extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'onBlur' | 'onKeyDown' | 'type' | 'defaultValue'
> {
  label: string;
  hint?: ReactNode;
  /** What to say about text that cannot be read, for example "Not a length. Try 12:34." */
  problem: string;
  /** Stands next to the text, for example a unit to choose. */
  beside?: ReactNode;
  value: T;
  format: (value: T) => string;
  /** Returns null for text that cannot be read, which leaves the last good value in place. */
  parse: (text: string) => T | null;
  onChange: (value: T) => void;
}

/**
 * A field for values with their own notation, such as "12:34" or "1.2M". It updates as soon as the
 * text makes sense, and tidies it up when you leave the field. Text that makes no sense gives way
 * to the last good value then, and a message says why until the next try.
 */
export function ParsedField<T>({
  label,
  hint,
  problem,
  beside,
  className,
  value,
  format,
  parse,
  onChange,
  ...props
}: ParsedFieldProps<T>) {
  const [draft, setDraft] = useState<string | null>(null);
  /** The value that stayed in place of unreadable text. The message ends when it changes. */
  const [kept, setKept] = useState<{ value: T } | null>(null);
  const unreadable = draft !== null && draft.trim() !== '' && parse(draft) === null;
  const refused = kept !== null && Object.is(kept.value, value);

  useEffect(() => {
    if (!unreadable) return;
    const timer = setTimeout(() => setKept({ value }), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [draft, unreadable, value]);

  const finish = () => {
    if (unreadable) setKept({ value });
    setDraft(null);
  };

  return (
    <Field label={label} hint={hint} error={refused ? problem : null} className={className}>
      {(ids) => {
        const input = (
          <TextInput
            {...props}
            {...ids}
            aria-invalid={(refused && unreadable) || undefined}
            value={draft ?? format(value)}
            onChange={(event) => {
              const text = event.target.value;
              setDraft(text);
              setKept(null);
              const parsed = parse(text);
              if (parsed !== null) onChange(parsed);
            }}
            onBlur={finish}
            onKeyDown={(event) => {
              if (event.key === 'Enter') finish();
              // Undo changes the value underneath, so the text being typed has to give way to it.
              if ((event.ctrlKey || event.metaKey) && /^[zy]$/i.test(event.key)) {
                setKept(null);
                setDraft(null);
              }
            }}
          />
        );
        return beside ? (
          <span className={s.pair}>
            {input}
            {beside}
          </span>
        ) : (
          input
        );
      }}
    </Field>
  );
}
