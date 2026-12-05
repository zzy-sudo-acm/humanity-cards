import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function MuseumDialog({
  label,
  onClose,
  children,
  testId,
  closeTestId,
  className = '',
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  testId?: string;
  closeTestId?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      data-testid={testId}
      className={`museum-dialog ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative">
        <button
          type="button"
          data-testid={closeTestId}
          className="museum-icon-button absolute top-1 right-1 z-10 sm:top-2 sm:right-2"
          onClick={onClose}
          aria-label="关闭"
        >
          <X size={19} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
