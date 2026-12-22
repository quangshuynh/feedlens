import { UserRound } from 'lucide-react';
import { formatDuration, formatNumber, parseCount, parseDuration } from '@/core/format';
import type { ImageRef, VideoAge, VideoStats } from '@/core/types';
import { useImageUrl } from '@/state/images';
import { NativeSelect, ParsedField } from '@/ui/Field';
import s from './fields.module.css';
import { FileButton } from './ImagePicker';
import { NOT_A_LENGTH, NOT_A_NUMBER, notWhole, parseWhole } from './problems';

const AGE_UNITS: readonly VideoAge['unit'][] = ['minute', 'hour', 'day', 'week', 'month', 'year'];

const AGE = { min: 1, max: 99 };

interface StatsFieldsProps {
  value: VideoStats;
  onChange: (patch: Partial<VideoStats>) => void;
}

/** Length, views and age, written the way people say them. */
export function StatsFields({ value, onChange }: StatsFieldsProps) {
  const { age } = value;
  return (
    <div className={s.stats}>
      <ParsedField
        label="Length"
        problem={NOT_A_LENGTH}
        value={value.durationSeconds}
        format={formatDuration}
        parse={parseDuration}
        onChange={(durationSeconds) => onChange({ durationSeconds })}
      />
      <ParsedField
        label="Views"
        problem={NOT_A_NUMBER}
        value={value.views}
        format={formatNumber}
        parse={parseCount}
        onChange={(views) => onChange({ views })}
      />
      <ParsedField
        label="Uploaded"
        className={s.age}
        inputMode="numeric"
        problem={notWhole(AGE.min, AGE.max)}
        value={age.value}
        format={String}
        parse={(text) => parseWhole(text, AGE.min, AGE.max)}
        onChange={(amount) => onChange({ age: { ...age, value: amount } })}
        beside={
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
        }
      />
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
