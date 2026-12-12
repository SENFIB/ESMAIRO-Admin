import {
  Ban,
  CalendarClock,
  CircleMinus,
  CirclePlus,
  CircleUserRound,
  FileKey,
  KeyRound,
  Search,
  ShieldCheck,
  UserRoundCheck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { type PartyOrder, type PartyUser, remaining, subscription, transitions } from '../contract';
import { EditUser, NewCodes, NewUser } from './Forms';
import {
  clock,
  date,
  fa,
  match,
  money,
  orderLabels,
  orderNo,
  period,
  statusLabels,
  subLabels,
} from './format';
import { Badge, Dialog, Empty, Identity, SearchField } from './Shared';
import { type Overlay, useParty } from './state';

function UserInfo({ user }: { user: PartyUser }) {
  const { show, edit, view, confirm } = useParty();
  const { id, status } = user;
  const sub = subscription(user, view.now);
  const blocked = status === 'blocked';
  return (
    <Dialog title="جزئیات کاربر" close={() => show(null)} wide>
      <div className="detail-top">
        <Identity user={user} detail />
        <Badge tone={status}>{statusLabels[status]}</Badge>
      </div>
      <dl className="properties">
        <div>
          <dt>تاریخ عضویت</dt>
          <dd>{date(user.joinedAt)}</dd>
        </div>
        <div>
          <dt>آخرین تغییر رمز</dt>
          <dd>{user.passwordChangedAt ? date(user.passwordChangedAt) : 'تغییر نکرده'}</dd>
        </div>
        <div>
          <dt>اشتراک</dt>
          <dd>
            {subLabels[sub]}
            {sub === 'active' && ` · ${fa(remaining(user, view.now))} روز باقی‌مانده`}
          </dd>
        </div>
        <div>
          <dt>تاریخ انقضا</dt>
          <dd>{user.expiresAt ? date(user.expiresAt) : '—'}</dd>
        </div>
      </dl>
      <h3>مدیریت اشتراک</h3>
      <div className="detail-actions">
        <button type="button" onClick={() => edit({ kind: 'edit', operation: 'extend', id })}>
          <CirclePlus />
          تمدید اشتراک
        </button>
        <button
          type="button"
          disabled={sub !== 'active'}
          onClick={() => edit({ kind: 'edit', operation: 'reduce', id })}
        >
          <CircleMinus />
          کاهش مدت
        </button>
        <button type="button" onClick={() => edit({ kind: 'edit', operation: 'set', id })}>
          <CalendarClock />
          تعیین مدت
        </button>
        <button
          type="button"
          disabled={sub === 'none'}
          className="sensitive"
          onClick={() =>
            confirm(
              { type: 'cancel', id },
              `اشتراک «${user.name}» لغو شود؟ تمام روزهای باقی‌مانده حذف می‌شوند.`,
            )
          }
        >
          <XCircle />
          لغو اشتراک
        </button>
      </div>
      <h3>مدیریت حساب</h3>
      <div className="detail-actions">
        <button type="button" onClick={() => edit({ kind: 'edit', operation: 'password', id })}>
          <KeyRound />
          تغییر رمز
        </button>
        <button
          type="button"
          className={blocked ? '' : 'sensitive'}
          onClick={() =>
            confirm(
              { type: 'status', id, status: blocked ? 'active' : 'blocked' },
              `حساب «${user.name}» ${blocked ? 'فعال' : 'مسدود'} شود؟`,
            )
          }
        >
          {blocked ? (
            <>
              <UserRoundCheck />
              رفع مسدودی
            </>
          ) : (
            <>
              <Ban />
              مسدودسازی
            </>
          )}
        </button>
      </div>
    </Dialog>
  );
}
const transitionNames = {
  pending: 'بازگشت به انتظار',
  paid: 'ثبت پرداخت',
  failed: 'ثبت پرداخت ناموفق',
  cancelled: 'لغو سفارش',
};
function OrderInfo({ order }: { order: PartyOrder }) {
  const { users, show, confirm } = useParty();
  const user = users.get(order.userId);
  const allowed = transitions[order.status];
  return (
    <Dialog title={`سفارش ${orderNo(order.id)}`} close={() => show(null)}>
      <div className="detail-top">
        {user && (
          <button type="button" className="name-btn" onClick={() => show({ kind: 'user', id: user.id })}>
            <Identity user={user} detail />
          </button>
        )}
        <Badge tone={order.status}>{orderLabels[order.status]}</Badge>
      </div>
      <dl className="properties">
        <div>
          <dt>نوع اشتراک</dt>
          <dd>{period(order.days)}</dd>
        </div>
        <div>
          <dt>مبلغ</dt>
          <dd>{money(order.amount)}</dd>
        </div>
        <div>
          <dt>تاریخ سفارش</dt>
          <dd>{date(order.createdAt)}</dd>
        </div>
        <div>
          <dt>ساعت ثبت</dt>
          <dd>{clock(order.createdAt)}</dd>
        </div>
      </dl>
      <div className="form">
        <p className="help-text">
          {allowed.length
            ? 'تغییر وضعیت فقط در فهرست و آمار نمونه اثر دارد. هیچ تراکنش مالی انجام نمی‌شود.'
            : 'سفارش لغو شده است و وضعیت آن قابل تغییر نیست.'}
        </p>
        {allowed.map((status) => (
          <button
            key={status}
            type="button"
            className={`btn ${status === 'cancelled' ? 'danger' : ''}`}
            onClick={() =>
              confirm(
                { type: 'order', id: order.id, status },
                `وضعیت سفارش ${orderNo(order.id)} به «${orderLabels[status]}» تغییر کند؟`,
              )
            }
          >
            {transitionNames[status]}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
function PanelSearch() {
  const [query, setQuery] = useState('');
  const { view, users, show, navigate } = useParty();
  const matches = view.data.users
    .filter((user) => match(`${user.name} ${user.username}`, query))
    .slice(0, 4);
  const orders = view.data.orders
    .filter((order) => match(`${orderNo(order.id)} ${users.get(order.userId)?.name}`, query))
    .slice(0, 3);
  const codes = view.data.codes.filter((code) => match(code.code, query)).slice(0, 3);
  return (
    <Dialog title="جست‌وجو در پنل" close={() => show(null)}>
      <SearchField placeholder="نام کاربر، شماره سفارش یا کد" value={query} change={setQuery} />
      {query.trim() ? (
        <div className="search-matches">
          {matches.map((user) => (
            <button key={user.id} type="button" onClick={() => show({ kind: 'user', id: user.id })}>
              <CircleUserRound />
              <bdi>{user.name}</bdi>
              <small dir="ltr">@{user.username}</small>
            </button>
          ))}
          {orders.map((order) => (
            <button key={order.id} type="button" onClick={() => show({ kind: 'order', id: order.id })}>
              <Search />
              <bdi>{orderNo(order.id)}</bdi>
              <small>{orderLabels[order.status]}</small>
            </button>
          ))}
          {codes.map((code) => (
            <button key={code.id} type="button" onClick={() => navigate('codes', '', code.code)}>
              <FileKey />
              <bdi>{code.code}</bdi>
              <small>کد فعال‌سازی</small>
            </button>
          ))}
          {!matches.length && !orders.length && !codes.length && <Empty />}
        </div>
      ) : (
        <p className="search-hint">برای جست‌وجو بین داده‌های نمونه شروع به نوشتن کنید.</p>
      )}
    </Dialog>
  );
}
function Guide() {
  const { show, view, signIn } = useParty();
  return (
    <Dialog title="راهنمای پنل" close={() => show(null)}>
      <div className="form">
        <h3>دادهٔ نمونه</h3>
        <p className="help-text">
          این پنل آزمایشی است. برای تغییر داده‌ها از «ورود آزمایشی» و اطلاعات همان فرم استفاده کنید.
          اطلاعات واقعی وارد نکنید.
        </p>
        <h3>مدیریت و جست‌وجو</h3>
        <p className="help-text">
          روی نام کاربر یا شماره سفارش بزنید تا جزئیات و عملیات را ببینید. برای جست‌وجوی سریع از{' '}
          <bdi>Ctrl + K</bdi> و برای جابه‌جایی روی تب‌ها از کلیدهای جهت‌نما استفاده کنید.
        </p>
        <h3>نشست مستقل</h3>
        <p className="help-text">
          تغییرات با خروج، پایان نشست ۳۰ دقیقه‌ای یا بازنشانی سرور محلی پاک می‌شوند. ورود به این پنل روی
          تب‌های دیگر اثری ندارد.
        </p>
        {!view.signedIn && (
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              show(null);
              signIn();
            }}
          >
            <ShieldCheck />
            ورود آزمایشی
          </button>
        )}
      </div>
    </Dialog>
  );
}
export function Details({ overlay }: { overlay: Overlay }) {
  const { view, users } = useParty();
  switch (overlay.kind) {
    case 'search':
      return <PanelSearch />;
    case 'guide':
      return <Guide />;
    case 'new-user':
      return <NewUser />;
    case 'new-codes':
      return <NewCodes />;
    case 'order': {
      const order = view.data.orders.find((o) => o.id === overlay.id);
      return order && <OrderInfo order={order} />;
    }
    case 'user':
    case 'edit': {
      const user = users.get(overlay.id);
      if (!user) return null;
      return overlay.kind === 'user' ? (
        <UserInfo user={user} />
      ) : (
        <EditUser user={user} operation={overlay.operation} />
      );
    }
  }
}
