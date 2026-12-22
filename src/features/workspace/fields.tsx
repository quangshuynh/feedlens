import { UserRound } from 'lucide-react';
import { formatDuration, formatNumber, parseCount, parseDuration } from '@/core/format';
import type { ImageRef, VideoAge, VideoStats } from '@/core/types';
import { useImageUrl } from '@/state/images';
import { Field, NativeSelect, ParsedInput } from '@/ui/Field';
import s from './fields.module.css';
import { FileButton } from './ImagePicker';

const AGE_UNITS: readonly VideoAge['unit'][] = ['minute', 'hour', 'day', 'week', 'month', 'year'];

const parseWhole = (text: string) => {
  const value = Number(text.trim());
  return Number.isInteger(value) && value >= 1 && value <= 99 ? value : null;
};

interface StatsFieldsProps {
  value: VideoStats;
  onChange: (patch: Partial<VideoStats>) => void;
}

/** Length, views and age, written the way people say them. */
export function StatsFields({ value, onChange }: StatsFieldsProps) {
  const { age } = value;
  return (
    <div className={s.stats}>
      <Field label="Length">
        {(ids) => (
          <ParsedInput
            {...ids}
            value={value.durationSeconds}
            format={formatDuration}
            parse={parseDuration}
            onChange={(durationSeconds) => onChange({ durationSeconds })}
          />
        )}
      </Field>
      <Field label="Views">
        {(ids) => (
          <ParsedInput
            {...ids}
            value={value.views}
            format={formatNumber}
            parse={parseCount}
            onChange={(views) => onChange({ views })}
          />
        )}
      </Field>
      <Field label="Uploaded" className={s.age}>
        {(ids) => (
          <span className={s.pair}>
            <ParsedInput
              {...ids}
              inputMode="numeric"
              className={s.amount}
              value={age.value}
              format={String}
              parse={parseWhole}
              onChange={(amount) => onChange({ age: { ...age, value: amount } })}
            />
            <NativeSelect
              aria-label="Uploaded, unit"
              value={age.unit}
              onChange={(event) =>
                onChange({ age: { ...age, unit: event.target.value as VideoAge['unit'] } })
              }
            >
              {AGE_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {age.value === 1 ? unit : `${unit}s`} ago
                </option>
              ))}
            </NativeSelect>
          </span>
        )}
      </Field>
    </div>
  );
}

interface AvatarPickerProps {
  picture: ImageRef | null;
  label: string;
  onFile: (file: File) => void;
}

export function AvatarPicker({ picture, label, onFile }: AvatarPickerProps) {
  const url = useImageUrl(picture);
  return (
    <FileButton
      label={label}
      className={s.avatar}
      onFiles={([file]) => {
        if (file) onFile(file);
      }}
    >
      {url ? <img src={url} alt="" /> : <UserRound size={20} strokeWidth={1.5} />}
    </FileButton>
  );
}
