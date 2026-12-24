import { useState } from 'react';

// Keep the original focus position for Cancel. Confirming is a separate
// target, so a double click on Clear cannot discard a user's work.
export function ConfirmRemoval({ label, confirm, onConfirm, className }: {
  label: string;
  confirm: string;
  onConfirm: () => void;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <span className="inline-flex max-w-full flex-wrap gap-2"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPending(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && pending) {
          event.currentTarget.querySelector('button')?.focus();
          setPending(false);
        }
      }}>
      <button type="button" className={className} aria-expanded={pending}
        onClick={() => setPending(!pending)}>{pending ? 'Cancel' : label}</button>
      {pending && <button type="button" className={className}
        onClick={() => { setPending(false); onConfirm(); }}>{confirm}</button>}
    </span>
  );
}
