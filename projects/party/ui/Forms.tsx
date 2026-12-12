import {
  Building2,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  LogIn,
  Mail,
  MessageCircle,
  Save,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { type Login, type PartyUser, remaining } from '../contract';
import { fa, latin } from './format';
import { Dialog, FormButtons, Identity, Notice, Spinner } from './Shared';
import { type Confirmation, useParty } from './state';

function PasswordField({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const [reveal, setReveal] = useState(false);
  const toggle = reveal ? 'پنهان کردن رمز' : 'نمایش رمز';
  return (
    <div className="field">
      <span>{label}</span>
      <div className="password-field">
        <input
          dir="ltr"
          aria-label={label}
          value={value}
          onChange={(e) => change(e.target.value)}
          type={reveal ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={64}
          required
        />
        <button
          type="button"
          className="icon-btn"
          title={toggle}
          aria-label={toggle}
          onClick={() => setReveal(!reveal)}
        >
          {reveal ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}
function Numeric({
  value,
  change,
  label,
}: {
  value: string;
  change: (s: string) => void;
  label: string;
}) {
  return (
    <label className="field">
      {label}
      <input
        inputMode="numeric"
        dir="ltr"
        maxLength={4}
        autoComplete="off"
        value={value}
        onChange={(e) => change(latin(e.target.value))}
        required
      />
    </label>
  );
}
function validNumber(value: string, min = 1, max = 3650) {
  return /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
}
const badDays = 'مدت اشتراک باید بین ۱ تا ۳٬۶۵۰ روز باشد.';
const badPassword = 'یک رمز ساختگی با حداقل ۸ نویسه وارد کنید.';

export function LoginDialog({
  submit,
  error,
  close,
}: {
  submit: (value: Login) => void;
  error: string;
  close: () => void;
}) {
  const { view, busy } = useParty();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const demo = view.sampleLogin;
  const [missing, setMissing] = useState(false);
  function login(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setMissing(true);
      return;
    }
    setMissing(false);
    submit({ username: username.trim(), password: latin(password) });
  }
  return (
    <Dialog title="ورود آزمایشی به Party" locked={busy} close={close}>
      <form noValidate onSubmit={login} className="form" autoComplete="off">
        <p className="help-text">برای ویرایش داده‌های نمونه وارد شوید. از رمز واقعی استفاده نکنید.</p>
        {demo && (
          <div className="login-hint">
            <div>
              <FlaskConical size={18} />
              <span>
                نام کاربری: <bdi>{demo.username}</bdi>
              </span>
              <span>
                رمز: <bdi>{demo.password}</bdi>
              </span>
            </div>
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setUsername(demo.username);
                setPassword(demo.password);
                setMissing(false);
              }}
            >
              پر کردن خودکار
            </button>
          </div>
        )}
        <label className="field">
          نام کاربری
          <input
            dir="ltr"
            autoComplete="off"
            value={username}
            maxLength={32}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>
        <PasswordField label="رمز آزمایشی" value={password} change={setPassword} />
        <Notice>{missing ? 'نام کاربری و رمز آزمایشی را وارد کنید.' : error}</Notice>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? <Spinner /> : <LogIn />}ورود به پنل
        </button>
      </form>
    </Dialog>
  );
}
const confirmTitles = {
  'create-user': 'ساخت کاربر',
  status: 'تغییر وضعیت کاربر',
  password: 'تغییر رمز',
  subscription: 'تغییر مدت اشتراک',
  cancel: 'لغو اشتراک',
  order: 'تغییر وضعیت سفارش',
  'create-codes': 'ساخت کد فعال‌سازی',
  'delete-code': 'حذف کد',
  settings: 'ذخیره تنظیمات',
  logout: 'خروج از پنل',
};
export function ConfirmDialog({
  pending,
  submit,
  error,
  close,
}: {
  pending: Confirmation;
  submit: () => void;
  error: string;
  close: () => void;
}) {
  const { busy } = useParty();
  const { action, description } = pending;
  const danger =
    ['cancel', 'delete-code', 'logout'].includes(action.type) ||
    (action.type === 'status' && action.status === 'blocked') ||
    (action.type === 'order' && action.status === 'cancelled') ||
    (action.type === 'subscription' && action.operation === 'reduce');
  return (
    <Dialog title={`تأیید ${confirmTitles[action.type]}`} locked={busy} close={close}>
      <div className="form">
        <p className={`confirm-message ${danger ? 'sensitive' : ''}`}>
          {danger ? <TriangleAlert /> : <ShieldCheck />}
          <span>{description}</span>
        </p>
        <Notice>{error}</Notice>
        <div className="dialog-actions">
          <button
            type="button"
            className={`btn ${danger ? 'danger' : 'primary'}`}
            disabled={busy}
            onClick={submit}
          >
            {busy && <Spinner />}تأیید
          </button>
          <button type="button" className="btn" disabled={busy} onClick={close}>
            انصراف
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function NewUser() {
  const { show, confirm } = useParty();
  const [days, setDays] = useState('30');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const close = () => show(null);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    const name = String(values.get('name')).trim();
    const username = String(values.get('username')).trim().toLowerCase();
    if (name.length < 2) return setError('نام کاربر را وارد کنید.');
    if (!/^[a-z0-9_]{3,32}$/.test(username))
      return setError('نام کاربری باید ۳ تا ۳۲ نویسه و شامل حروف انگلیسی، عدد یا زیرخط باشد.');
    if (password.length < 8 || !password.trim()) return setError(badPassword);
    if (!validNumber(days, 0)) return setError('مدت را بین صفر تا ۳٬۶۵۰ روز وارد کنید.');
    setError('');
    confirm(
      { type: 'create-user', name, username, password, days: Number(days) },
      `کاربر نمونه «${name}» ${Number(days) ? `با ${fa(Number(days))} روز اشتراک` : 'بدون اشتراک'} ساخته شود؟`,
    );
  }
  return (
    <Dialog title="ساخت کاربر جدید" close={close}>
      <form className="form" noValidate onSubmit={submit} autoComplete="off">
        <p className="help-text">فقط نام و رمز ساختگی وارد کنید. رمز در این نسخه ذخیره نمی‌شود.</p>
        <label className="field">
          نام نمایشی
          <input name="name" maxLength={60} required />
        </label>
        <label className="field">
          نام کاربری
          <input name="username" dir="ltr" maxLength={32} autoCapitalize="none" required />
        </label>
        <PasswordField label="رمز کاربر (حداقل ۸ نویسه)" value={password} change={setPassword} />
        <Numeric label="مدت اشتراک به روز (صفر برای بدون اشتراک)" value={days} change={setDays} />
        <Notice>{error}</Notice>
        <FormButtons submit="ساخت کاربر" close={close} />
      </form>
    </Dialog>
  );
}
const editLabels = {
  password: 'تغییر رمز',
  set: 'تعیین مدت اشتراک',
  extend: 'تمدید اشتراک',
  reduce: 'کاهش مدت اشتراک',
};
export function EditUser({ user, operation }: { user: PartyUser; operation: keyof typeof editLabels }) {
  const { view, show, confirm } = useParty();
  const current = remaining(user, view.now);
  const [days, setDays] = useState(operation === 'reduce' ? '1' : '30');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const close = () => show({ kind: 'user', id: user.id });
  function submit(e: FormEvent) {
    e.preventDefault();
    const id = user.id;
    if (operation === 'password') {
      if (password.length < 8 || !password.trim()) return setError(badPassword);
      setError('');
      return confirm({ type: 'password', id, password }, `تغییر رمز «${user.name}» شبیه‌سازی شود؟`);
    }
    if (!validNumber(days)) return setError(badDays);
    const value = Number(days);
    const total = operation === 'set' ? value : current + (operation === 'reduce' ? -1 : 1) * value;
    if (total < 0 || total > 3650)
      return setError('مدت نهایی نمی‌تواند کمتر از صفر یا بیشتر از ۳٬۶۵۰ روز باشد.');
    setError('');
    confirm(
      { type: 'subscription', operation, id, days: value },
      `مدت باقی‌مانده اشتراک «${user.name}» از ${fa(current)} به ${fa(total)} روز تغییر کند؟`,
    );
  }
  return (
    <Dialog title={editLabels[operation]} close={close}>
      <form className="form" noValidate onSubmit={submit} autoComplete="off">
        <Identity user={user} detail />
        {operation === 'password' ? (
          <>
            <p className="help-text">این عملیات آزمایشی است. رمز واقعی وارد نکنید.</p>
            <PasswordField label="رمز جدید (حداقل ۸ نویسه)" value={password} change={setPassword} />
          </>
        ) : (
          <>
            <p className="help-text">
              مدت باقی‌مانده: {fa(current)} روز{' '}
              {operation === 'set' && '· مدت جدید از امروز محاسبه می‌شود.'}
            </p>
            <Numeric
              label={
                operation === 'extend'
                  ? 'تعداد روز تمدید'
                  : operation === 'reduce'
                    ? 'تعداد روز کاهش'
                    : 'مدت جدید به روز'
              }
              value={days}
              change={setDays}
            />
          </>
        )}
        <Notice>{error}</Notice>
        <FormButtons submit="ادامه" close={close} />
      </form>
    </Dialog>
  );
}
export function NewCodes() {
  const { confirm, show } = useParty();
  const [days, setDays] = useState('30');
  const [count, setCount] = useState('1');
  const [error, setError] = useState('');
  const close = () => show(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!validNumber(days)) return setError(badDays);
    if (!validNumber(count, 1, 50)) return setError('تعداد کد باید بین ۱ تا ۵۰ باشد.');
    setError('');
    confirm(
      { type: 'create-codes', days: Number(days), count: Number(count) },
      `${fa(Number(count))} کد نمونه با اشتراک ${fa(Number(days))} روزه ساخته شود؟`,
    );
  }
  return (
    <Dialog title="ساخت کد فعال‌سازی" close={close}>
      <form className="form" onSubmit={submit} noValidate>
        <p className="help-text">کدهای نمونه برای فعال‌سازی واقعی معتبر نیستند.</p>
        <Numeric value={days} change={setDays} label="مدت اشتراک به روز" />
        <Numeric value={count} change={setCount} label="تعداد کد (حداکثر ۵۰)" />
        <Notice>{error}</Notice>
        <FormButtons submit="ساخت کد" close={close} />
      </form>
    </Dialog>
  );
}

export function Settings() {
  const { view, confirm } = useParty();
  const [draft, setDraft] = useState(view.data.settings);
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    const settings = {
      brand: draft.brand.trim(),
      email: draft.email.trim(),
      contact: draft.contact.trim(),
    };
    if (
      settings.brand.length < 2 ||
      settings.contact.length < 2 ||
      !/^\S+@\S+\.\S+$/.test(settings.email)
    )
      return setError('نام برند، ایمیل معتبر و راه تماس را کامل کنید.');
    setError('');
    confirm({ type: 'settings', settings }, 'تغییرات برند و اطلاعات تماس در این نشست ذخیره شوند؟');
  }
  return (
    <div className="party-settings">
      <form className="surface form" onSubmit={submit} noValidate autoComplete="off">
        <h2>
          <Building2 />
          اطلاعات برند
        </h2>
        <p className="help-text">این فرم برای آزمون است؛ اطلاعات واقعی وارد نکنید.</p>
        <label className="field">
          نام برند
          <input
            dir="auto"
            value={draft.brand}
            onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
            maxLength={60}
          />
        </label>
        <label className="field">
          ایمیل پشتیبانی
          <input
            type="email"
            dir="ltr"
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            maxLength={120}
          />
        </label>
        <label className="field">
          راه تماس
          <input
            dir="auto"
            value={draft.contact}
            onChange={(e) => setDraft({ ...draft, contact: e.target.value })}
            maxLength={120}
          />
        </label>
        <Notice>{error}</Notice>
        <div className="dialog-actions">
          <button type="submit" className="btn primary">
            <Save />
            ذخیره تغییرات
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setDraft(view.data.settings);
              setError('');
            }}
          >
            بازنشانی
          </button>
        </div>
      </form>
      <section className="surface preview-brand">
        <h2>پیش‌نمایش</h2>
        <strong>
          <bdi>{draft.brand || '—'}</bdi>
        </strong>
        <p>
          <Mail />
          <bdi>{draft.email || '—'}</bdi>
        </p>
        <p>
          <MessageCircle />
          <bdi>{draft.contact || '—'}</bdi>
        </p>
        <p className="help-text">
          <KeyRound />
          تنظیمات این برنامه از سایر تب‌ها مستقل است.
        </p>
      </section>
    </div>
  );
}
