import { ImageUp } from 'lucide-react';
import { useId, useRef, useState, type DragEvent, type ReactNode } from 'react';
import { IMAGE_ACCEPT, imageFilesFrom } from '@/media/ingest';
import { cx } from '@/ui/cx';
import s from './ImagePicker.module.css';

interface FileButtonProps {
  label: string;
  /** File types to offer. Images by default. */
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  className?: string;
  children: ReactNode;
}

/** A real file field under any look, so it works with every input method. */
export function FileButton({
  label,
  accept = IMAGE_ACCEPT,
  multiple = false,
  onFiles,
  className,
  children,
}: FileButtonProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={cx(s.fileButton, className)}>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className={s.input}
        aria-label={label}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Clearing the field lets someone pick the same file again.
          event.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
      {children}
    </label>
  );
}

interface ThumbnailWellProps {
  url: string | null | undefined;
  /** False when nothing was ever chosen, as opposed to an image that went missing. */
  hasImage: boolean;
  label: string;
  onFile: (file: File) => void;
  children?: ReactNode;
}

/** A 16:9 frame that shows an image, or invites one. Drop, click or press Enter to replace it. */
export function ThumbnailWell({ url, hasImage, label, onFile, children }: ThumbnailWellProps) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const takesFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files');

  return (
    // The drop area only adds to the file field inside it, which stays the accessible control.
    <div
      className={cx(s.well, over && s.over)}
      onDragEnter={(event) => {
        if (!takesFiles(event)) return;
        depth.current += 1;
        setOver(true);
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setOver(false);
      }}
      onDragOver={(event) => takesFiles(event) && event.preventDefault()}
      onDrop={(event) => {
        depth.current = 0;
        setOver(false);
        const [file] = imageFilesFrom(event.dataTransfer);
        if (!file) return;
        // Handled here, so the page-wide drop does not add it a second time.
        event.preventDefault();
        event.stopPropagation();
        onFile(file);
      }}
    >
      <FileButton label={label} className={s.wellButton} onFiles={([file]) => file && onFile(file)}>
        {url ? (
          <img src={url} alt="" />
        ) : (
          <span className={s.invite}>
            <ImageUp size={22} strokeWidth={1.5} />
            {hasImage && url === null ? (
              <>
                <strong>This image is no longer stored</strong>
                <span>Choose the file again to bring it back</span>
              </>
            ) : hasImage ? null : (
              <>
                <strong>Add a thumbnail</strong>
                <span>Drop, paste or choose an image</span>
              </>
            )}
          </span>
        )}
      </FileButton>
      {children}
    </div>
  );
}
