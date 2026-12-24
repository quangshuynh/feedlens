import s from './Spinner.module.css';

export function Spinner({ label, size = 16 }: { label?: string; size?: number }) {
  return (
    <span className={s.wrap} role={label ? 'status' : undefined}>
      <svg className={s.spinner} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" opacity="0.25" />
        <path d="M8 1.5A6.500 6.500 0 0 1 14.500 8" fill="none" stroke="currentColor" />
      </svg>
      {label}
    </span>
  );
}
