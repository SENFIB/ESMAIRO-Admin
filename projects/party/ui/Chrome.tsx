import {
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  CircleHelp,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShoppingBag,
  UsersRound,
  X,
} from 'lucide-react';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PanelProps } from '../../../core/panel';
import { DAY } from '../contract';
import avatar from './demo-avatar.webp';
import { clock, fa, fullDate } from './format';
import { type Page, titles, useParty } from './state';

const pages = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'users', icon: UsersRound },
  { key: 'orders', icon: ShoppingBag },
  { key: 'codes', icon: KeyRound },
  { key: 'settings', icon: Settings2 },
] as const;

function Waves() {
  return (
    <svg
      className="sample-waves"
      viewBox="0 0 210 79"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: 26 }, (_, i) => {
        const d = `M-5 ${24 + i * 2} Q 35 ${-7 + i * 3} 92 ${43 + i * 1.6} C 148 ${90 - i * 1.7} 170 ${10 + i * 2.5} 216 ${13 + i * 1.5}`;
        return <path key={d} d={d} stroke="currentColor" strokeWidth=".65" opacity={0.54 - i * 0.014} />;
      })}
    </svg>
  );
}
function AccountAction({ close }: { close: () => void }) {
  const { view, signIn, confirm, busy } = useParty();
  return (
    <button
      type="button"
      className={`account-action${view.signedIn ? ' logout' : ''}`}
      disabled={busy}
      onClick={() => {
        close();
        if (!view.signedIn) signIn();
        else
          confirm(
            { type: 'logout' },
            'از پنل Party خارج می‌شوید و تغییرات نمونه این نشست پاک می‌شوند. سایر برنامه‌ها تغییری نمی‌کنند.',
          );
      }}
    >
      {view.signedIn ? (
        <>
          <LogOut />
          خروج از پنل
        </>
      ) : (
        <>
          <LogIn />
          ورود آزمایشی
        </>
      )}
    </button>
  );
}
function Sidebar({ page, close, pending }: { page: Page; close: () => void; pending: number }) {
  const { view, navigate, show } = useParty();
  return (
    <div className="side-content">
      <div className="side-label">
        منوی اصلی
        <button type="button" className="icon-btn close-drawer" aria-label="بستن منو" onClick={close}>
          <X />
        </button>
      </div>
      <nav aria-label="پنل ESMAIRO Party">
        {pages.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-current={page === key ? 'page' : undefined}
            className="nav-link"
            onClick={() => {
              navigate(key);
              close();
            }}
          >
            <Icon />
            {titles[key]}
            {key === 'orders' && pending > 0 && (
              <span className="pending-count" title="سفارش‌های در انتظار">
                {fa(pending)}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <button
          type="button"
          className="nav-link guide-btn"
          onClick={() => {
            close();
            show({ kind: 'guide' });
          }}
        >
          <CircleHelp />
          راهنمای پنل
        </button>
        <div className="demo-note">
          <strong>
            <FlaskConical size={18} />
            حالت آزمایشی
          </strong>
          <p>
            {view.signedIn
              ? 'تغییرات فقط تا پایان نشست آزمایشی ذخیره می‌شوند.'
              : 'این پنل به داده‌های واقعی متصل نیست.'}
          </p>
          <Waves />
        </div>
        <AccountAction close={close} />
      </div>
    </div>
  );
}
function useOutside(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        ref.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', dismiss);
    };
  }, [ref, open, close]);
}
function Tools({ pending }: { pending: number }) {
  const { view, show, navigate } = useParty();
  const [popup, setPopup] = useState<'bell' | 'profile' | null>(null);
  const [read, setRead] = useState(false);
  const bell = useRef<HTMLDivElement>(null);
  const profile = useRef<HTMLDivElement>(null);
  const close = () => setPopup(null);
  useOutside(bell, popup === 'bell', close);
  useOutside(profile, popup === 'profile', close);
  const expiring = view.data.users.filter(
    (u) => u.expiresAt && u.expiresAt > view.now && u.expiresAt <= view.now + DAY * 3,
  ).length;
  return (
    <>
      <div className="quick-tools">
        <button
          type="button"
          className="icon-btn quick-search"
          aria-label="جست‌وجو در پنل"
          title="جست‌وجو (Ctrl + K)"
          onClick={() => show({ kind: 'search' })}
        >
          <Search />
        </button>
        <div className="popup-anchor" ref={bell}>
          <button
            type="button"
            className="icon-btn bell"
            title="اعلان‌ها"
            aria-label="اعلان‌ها"
            aria-expanded={popup === 'bell'}
            onClick={() => {
              setPopup(popup === 'bell' ? null : 'bell');
              setRead(true);
            }}
          >
            <Bell />
            {!read && !!(pending + expiring) && <span />}
          </button>
          {popup === 'bell' && (
            <div className="panel-popup alerts-popup">
              <h3>اعلان‌ها</h3>
              {pending > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('orders', 'pending');
                  }}
                >
                  <ShoppingBag />
                  {fa(pending)} سفارش در انتظار بررسی
                  <ChevronLeft />
                </button>
              )}
              {expiring > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('users', 'active');
                  }}
                >
                  <CalendarDays />
                  {fa(expiring)} اشتراک در آستانه انقضا
                  <ChevronLeft />
                </button>
              )}
              {!pending && !expiring && <p>اعلان تازه‌ای ندارید.</p>}
            </div>
          )}
        </div>
      </div>
      <div className="popup-anchor account-slot" ref={profile}>
        <button
          type="button"
          className="profile-btn"
          aria-label="حساب آزمایشی"
          aria-expanded={popup === 'profile'}
          onClick={() => setPopup(popup === 'profile' ? null : 'profile')}
        >
          <img src={avatar} alt="" width={38} height={38} />
          <span>{view.signedIn ? 'مدیر نمونه' : 'حساب آزمایشی'}</span>
          <ChevronDown size={16} />
        </button>
        {popup === 'profile' && (
          <div className="panel-popup profile-popup">
            <h3 dir="ltr">ESMAIRO Party</h3>
            <p>
              {view.signedIn
                ? 'نشست آزمایشی فعال است.'
                : 'در حالت مشاهده هستید. برای ویرایش داده‌های نمونه وارد شوید.'}
            </p>
            <AccountAction close={close} />
          </div>
        )}
      </div>
    </>
  );
}
export function Chrome({ page, slots }: { page: Page; slots: PanelProps }) {
  const { view } = useParty();
  const drawer = useRef<HTMLDialogElement>(null);
  const pending = view.data.orders.filter((o) => o.status === 'pending').length;
  const close = () => drawer.current?.close();
  useEffect(() => {
    const query = matchMedia('(min-width: 981px)');
    const onChange = () => {
      if (query.matches) drawer.current?.close();
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return (
    <>
      {slots.toolbar && createPortal(<Tools pending={pending} />, slots.toolbar)}
      {slots.mobileMenu &&
        createPortal(
          <button
            className="icon-btn"
            aria-label="باز کردن منو"
            type="button"
            onClick={() => drawer.current?.showModal()}
          >
            <Menu />
          </button>,
          slots.mobileMenu,
        )}
      <aside className="party-rail">
        <Sidebar page={page} pending={pending} close={close} />
      </aside>
      <dialog
        className="party-drawer"
        aria-label="منوی پنل"
        ref={drawer}
        onPointerDown={(e) => {
          if (e.target === drawer.current) close();
        }}
      >
        <Sidebar page={page} pending={pending} close={close} />
      </dialog>
    </>
  );
}
export function PageHeader({ page, reload }: { page: Page; reload: () => void }) {
  const { view, busy, edit } = useParty();
  const { users, codes, orders } = view.data;
  const labels = {
    dashboard: fullDate(view.now),
    users: `${fa(users.length)} کاربر`,
    orders: `${fa(orders.length)} سفارش`,
    codes: `${fa(codes.length)} کد`,
    settings: 'برند و اطلاعات تماس',
  };
  const addUser = page === 'dashboard' || page === 'users';
  const refresh = `به‌روزرسانی · آخرین دریافت ${clock(view.now)}`;
  return (
    <div className="page-head">
      <div>
        <div className="page-title">
          <h1>{titles[page]}</h1>
          <span className="sample">
            <FlaskConical size={14} />
            دادهٔ نمونه
          </span>
        </div>
        <p>
          {page === 'dashboard' && <CalendarDays size={15} />}
          {labels[page]}
        </p>
      </div>
      <div className="page-actions">
        <button
          type="button"
          className="icon-btn refresh-btn"
          aria-label="به‌روزرسانی"
          disabled={busy}
          title={refresh}
          onClick={reload}
        >
          <RefreshCw className={busy ? 'spin' : ''} />
        </button>
        {(addUser || page === 'codes') && (
          <button
            type="button"
            className="btn primary"
            disabled={busy}
            onClick={() => edit({ kind: addUser ? 'new-user' : 'new-codes' })}
          >
            <Plus />
            {addUser ? 'کاربر جدید' : 'ساخت کد'}
          </button>
        )}
      </div>
    </div>
  );
}
