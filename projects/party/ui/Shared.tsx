import { Check, ChevronDown, CircleAlert, Inbox, LoaderCircle, Search, X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import type { PartyUser } from '../contract';
import { useParty } from './state';

export function Dialog({
  title,
  children,
  close,
  locked = false,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  locked?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`party-dialog${wide ? ' wide' : ''}`}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) close();
      }}
      onPointerDown={(event) => {
        if (!locked && event.target === ref.current) close();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <h2 id={id}>{title}</h2>
          <button className="icon-btn" type="button" disabled={locked} onClick={close} aria-label="بستن">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Notice({ children }: { children?: ReactNode }) {
  return children ? (
    <p className="notice" role="alert">
      <CircleAlert size={18} />
      {children}
    </p>
  ) : null;
}
export function Toast({
  message,
  error,
  dismiss,
}: {
  message: string;
  error?: boolean;
  dismiss: () => void;
}) {
  return (
    <div className={`party-toast ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>
      {error ? <CircleAlert /> : <Check />}
      <p>{message}</p>
      <button type="button" onClick={dismiss} aria-label="بستن پیام">
        <X size={16} />
      </button>
    </div>
  );
}
export function Spinner() {
  return <LoaderCircle size={18} className="spin" aria-label="در حال انجام" />;
}
export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`status status-${tone}`}>{children}</span>;
}
export function Identity({
  user,
  detail = false,
  small = false,
}: {
  user: PartyUser;
  detail?: boolean;
  small?: boolean;
}) {
  return (
    <div className={`identity${detail ? ' detailed' : ''}${small ? ' small' : ''}`}>
      <span aria-hidden="true" className={`initial tint-${user.id % 6}`}>
        {user.name[0]}
      </span>
      <span className="identity-name">
        <bdi>{user.name}</bdi>
        {detail && <span dir="ltr">@{user.username}</span>}
      </span>
    </div>
  );
}
export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Record<string, string>;
}) {
  return (
    <label className="select-wrap">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" />
    </label>
  );
}
export function SearchField({
  value,
  change,
  placeholder,
}: {
  value: string;
  change: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="search-wrap">
      <Search size={19} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={80}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button
          className="icon-btn"
          type="button"
          aria-label="پاک کردن جست‌وجو"
          onClick={() => change('')}
        >
          <X />
        </button>
      )}
    </div>
  );
}
export function Empty({ reset }: { reset?: () => void }) {
  return (
    <div className="empty-result">
      <Inbox size={37} />
      <h3>موردی پیدا نشد</h3>
      {reset && (
        <button className="text-button" type="button" onClick={reset}>
          پاک کردن جست‌وجو و فیلترها
        </button>
      )}
    </div>
  );
}
export function FormButtons({ submit, close }: { submit: string; close: () => void }) {
  const { busy } = useParty();
  return (
    <div className="dialog-actions">
      <button type="submit" className="btn primary" disabled={busy}>
        {busy && <Spinner />}
        {submit}
      </button>
      <button type="button" className="btn" onClick={close} disabled={busy}>
        انصراف
      </button>
    </div>
  );
}
