import { useId, useState, type ComponentProps, type ReactNode } from 'react';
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
        <p id={noteId} className={cx(s.note, error && s.error)}>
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

interface ParsedInputProps<T> extends Omit<
  ComponentProps<'input'>,
  'value' | 'onChange' | 'type' | 'defaultValue'
> {
  value: T;
  format: (value: T) => string;
  /** Returns null for text that cannot be read, which leaves the last good value in place. */
  parse: (text: string) => T | null;
  onChange: (value: T) => void;
}

/**
 * A text field for values with their own notation, such as "12:34" or "1.2M".
 * It updates as soon as the text makes sense, and tidies it up when you leave the field.
 */
export function ParsedInput<T>({
  value,
  format,
  parse,
  onChange,
  onBlur,
  onKeyDown,
  ...props
}: ParsedInputProps<T>) {
  const [draft, setDraft] = useState<string | null>(null);
  const unreadable = draft !== null && draft.trim() !== '' && parse(draft) === null;
  return (
    <TextInput
      {...props}
      value={draft ?? format(value)}
      aria-invalid={unreadable || undefined}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const parsed = parse(text);
        if (parsed !== null) onChange(parsed);
      }}
      onBlur={(event) => {
        setDraft(null);
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        // Undo changes the value underneath, so the text being typed has to give way to it.
        const undoes = (event.ctrlKey || event.metaKey) && /^[zy]$/i.test(event.key);
        if (event.key === 'Enter' || undoes) setDraft(null);
        onKeyDown?.(event);
      }}
    />
  );
}
