import { TextInput } from './Field';

interface RenameFieldProps {
  label: string;
  name: string;
  maxLength: number;
  className?: string;
  onRename: (name: string) => void;
  /** Called when the field is no longer needed, whether or not the name has changed. */
  onClose: () => void;
}

/** Stands in for a name while it is being changed. Escape keeps the old one. */
export function RenameField({
  label,
  name,
  maxLength,
  className,
  onRename,
  onClose,
}: RenameFieldProps) {
  return (
    <TextInput
      aria-label={label}
      className={className}
      defaultValue={name}
      maxLength={maxLength}
      data-uses-escape
      ref={(input) => input?.focus()}
      onFocus={(event) => event.target.select()}
      onBlur={(event) => {
        onRename(event.target.value);
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
        if (event.key === 'Escape') onClose();
      }}
    />
  );
}
