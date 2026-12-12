import { RefreshCw, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { moduleClient, RequestError } from '../../core/client';
import type { PanelProps } from '../../core/panel';
import type { Login, PartyAction, PartyView } from './contract';
import { Chrome, PageHeader } from './ui/Chrome';
import { Dashboard } from './ui/Dashboard';
import { Details } from './ui/Details';
import { ConfirmDialog, LoginDialog, Settings } from './ui/Forms';
import { Records } from './ui/Lists';
import { Spinner, Toast } from './ui/Shared';
import { type Change, type Confirmation, type Overlay, type Page, PartyContext } from './ui/state';
import './ui/party.css';

const errors: Record<string, string> = {
  server: 'سرور پنل پاسخ معتبری نداد. کمی بعد دوباره تلاش کنید.',
  session: 'نشست آزمایشی پایان یافته است. دوباره وارد شوید.',
  cookies: 'نشست برقرار نشد. تنظیمات کوکی را بررسی کنید یا پنل را در برگه‌ای جدا باز کنید.',
  login: 'نام کاربری یا رمز آزمایشی نادرست است.',
  origin: 'مبدأ این درخواست مجاز نیست. پنل را از نشانی اصلی باز کنید.',
  size: 'حجم اطلاعات ورودی بیش از حد مجاز است.',
  invalid: 'اطلاعات واردشده معتبر نیست. فیلدها را بررسی کنید.',
  duplicate: 'این نام کاربری قبلاً ثبت شده است. یک نام دیگر انتخاب کنید.',
  duration: 'مدت نهایی باید بین صفر تا ۳٬۶۵۰ روز باشد.',
  transition: 'این تغییر وضعیت برای سفارش مجاز نیست.',
  missing: 'این مورد دیگر در فهرست وجود ندارد. صفحه را به‌روز کنید.',
  limit: 'ظرفیت این نشست آزمایشی تکمیل شده است.',
};
const success: Record<Change['type'], string> = {
  'create-user': 'کاربر نمونه ساخته شد.',
  password: 'تغییر رمز شبیه‌سازی شد.',
  status: 'وضعیت حساب تغییر کرد.',
  subscription: 'مدت اشتراک تغییر کرد.',
  cancel: 'اشتراک لغو شد.',
  order: 'وضعیت سفارش به‌روز شد.',
  'create-codes': 'کدهای نمونه ساخته شدند.',
  'delete-code': 'کد نمونه حذف شد.',
  settings: 'تنظیمات نمونه ذخیره شد.',
  logout: 'از پنل Party خارج شدید.',
};
function explain(error: unknown) {
  return error instanceof RequestError
    ? (errors[error.message] ?? errors.server)
    : 'ارتباط با سرور پنل برقرار نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید.';
}

export default function PartyPanel(slots: PanelProps) {
  const api = useMemo(() => moduleClient<PartyView, Login, PartyAction>(slots.project), [slots.project]);
  const [view, setView] = useState<PartyView | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [route, setRoute] = useState({ page: 'dashboard' as Page, filter: '', query: '', revision: 0 });
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [pending, setPending] = useState<Confirmation | null>(null);
  const [login, setLogin] = useState(false);
  const [toast, setToast] = useState<{ message: string; error: boolean } | null>(null);
  const resume = useRef<(() => void) | null>(null);
  const scroll = useRef<HTMLElement>(null);
  const users = useMemo(() => new Map(view?.data.users.map((user) => [user.id, user])), [view]);
  const notify = useCallback(
    (message: string, isError = false) => setToast({ message, error: isError }),
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), toast.error ? 6000 : 3500);
    return () => window.clearTimeout(timeout);
  }, [toast]);
  const reload = useCallback(async () => {
    setError('');
    setBusy(true);
    try {
      setView(await api.read());
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  }, [api]);
  useEffect(() => {
    void reload();
  }, [reload]);
  useEffect(() => {
    function search(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!document.querySelector('dialog[open]')) setOverlay({ kind: 'search' });
      }
    }
    if (slots.active) document.addEventListener('keydown', search);
    return () => document.removeEventListener('keydown', search);
  }, [slots.active]);

  const navigate = (page: Page, filter = '', query = '') => {
    setRoute((old) => ({ page, filter, query, revision: old.revision + 1 }));
    setOverlay(null);
    scroll.current?.scrollTo({ top: 0 });
  };
  function requireSession(callback: () => void) {
    if (view?.signedIn) {
      callback();
      return;
    }
    resume.current = callback;
    setError('');
    setLogin(true);
  }
  function confirm(action: Change, description: string) {
    requireSession(() => {
      setError('');
      setPending({ action, description });
    });
  }
  async function enter(credentials: Login) {
    setBusy(true);
    setError('');
    try {
      await api.login(credentials);
      const session = await api.read();
      if (!session.signedIn) throw new RequestError('cookies');
      setView(session);
      setLogin(false);
      notify('ورود آزمایشی موفق بود.');
      resume.current?.();
      resume.current = null;
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!pending || busy) return;
    const { action } = pending;
    setBusy(true);
    setError('');
    try {
      const updated = await (action.type === 'logout' ? api.logout() : api.act(action));
      setView(updated);
      setPending(null);
      switch (action.type) {
        case 'logout':
          navigate('dashboard');
          break;
        case 'create-user':
          navigate('users');
          break;
        case 'create-codes':
          navigate('codes');
          break;
        case 'order':
          setOverlay({ kind: 'order', id: action.id });
          break;
        case 'cancel':
        case 'status':
        case 'password':
        case 'subscription':
          setOverlay({ kind: 'user', id: action.id });
          break;
        default:
          setOverlay(null);
      }
      notify(success[action.type]);
    } catch (e) {
      if (e instanceof RequestError && e.message === 'session') {
        setOverlay(null);
        setPending(null);
        navigate('dashboard');
        setView(null);
        notify(explain(e), true);
        await reload();
      } else setError(explain(e));
    } finally {
      setBusy(false);
    }
  }

  if (!view)
    return (
      <div className="party-connection">
        {error ? (
          <div role="alert" className="surface">
            <WifiOff size={38} />
            <h2>دریافت داده‌های نمونه ممکن نشد</h2>
            <p>{error}</p>
            <button type="button" className="btn primary" onClick={reload}>
              <RefreshCw />
              تلاش دوباره
            </button>
          </div>
        ) : (
          <div role="status">
            <Spinner />
            <span>در حال دریافت داده‌های نمونه…</span>
          </div>
        )}
      </div>
    );
  const { page, filter, query, revision } = route;
  return (
    <PartyContext.Provider
      value={{
        view,
        users,
        busy,
        navigate,
        show: setOverlay,
        confirm,
        signIn: () => requireSession(() => {}),
        edit: (next) => requireSession(() => setOverlay(next)),
        notify,
      }}
    >
      <div className="party">
        <Chrome page={page} slots={slots} />
        <main className="party-main" ref={scroll}>
          <div className="page-inner">
            <PageHeader page={page} reload={reload} />
            {!login && !pending && error && (
              <div className="refresh-warning" role="alert">
                {error}
                <button type="button" className="text-button" onClick={reload}>
                  تلاش دوباره
                </button>
              </div>
            )}
            {page === 'dashboard' ? (
              <Dashboard />
            ) : page === 'settings' ? (
              <Settings />
            ) : (
              <Records key={revision} kind={page} filter={filter} search={query} />
            )}
          </div>
        </main>
        {overlay && <Details overlay={overlay} />}
        {login && (
          <LoginDialog
            submit={enter}
            error={error}
            close={() => {
              resume.current = null;
              setLogin(false);
              setError('');
            }}
          />
        )}
        {pending && (
          <ConfirmDialog
            pending={pending}
            submit={submit}
            error={error}
            close={() => {
              setPending(null);
              setError('');
            }}
          />
        )}
        {toast && <Toast {...toast} dismiss={() => setToast(null)} />}
      </div>
    </PartyContext.Provider>
  );
}
