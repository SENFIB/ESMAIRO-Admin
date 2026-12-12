import { ChevronLeft, ChevronRight, Copy, Ellipsis, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import {
  type ActivationCode,
  type PartyOrder,
  type PartyUser,
  remaining,
  subscription,
} from '../contract';
import { date, fa, match, orderLabels, orderNo, period, statusLabels, subLabels } from './format';
import { Badge, Empty, Identity, SearchField, Select } from './Shared';
import { useParty } from './state';
import './lists.css';

function Table({ captions, children }: { captions: string[]; children: ReactNode }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          {captions.map((value) => (
            <th scope="col" key={value}>
              {value}
            </th>
          ))}
          <th aria-label="عملیات" />
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
function More({ label, open }: { label: string; open: () => void }) {
  return (
    <td className="row-tools">
      <button type="button" aria-label={label} title="مشاهده جزئیات" className="icon-btn" onClick={open}>
        <Ellipsis />
      </button>
    </td>
  );
}
export function OrdersTable({ orders }: { orders: PartyOrder[] }) {
  const { users, show } = useParty();
  if (!orders.length) return <Empty />;
  return (
    <Table captions={['کاربر', 'شماره سفارش', 'نوع اشتراک', 'مبلغ (تومان)', 'وضعیت', 'تاریخ سفارش']}>
      {orders.map((order) => {
        const user = users.get(order.userId);
        const open = () => show({ kind: 'order', id: order.id });
        return (
          <tr key={order.id}>
            <td className="row-title">
              {user && (
                <button
                  type="button"
                  className="name-btn"
                  onClick={() => show({ kind: 'user', id: user.id })}
                >
                  <Identity user={user} />
                </button>
              )}
            </td>
            <td data-label="شماره سفارش">
              <button type="button" className="order-link" dir="ltr" onClick={open}>
                {orderNo(order.id)}
              </button>
            </td>
            <td data-label="نوع اشتراک">{period(order.days)}</td>
            <td data-label="مبلغ (تومان)" className="cell-strong">
              {fa(order.amount)}
            </td>
            <td data-label="وضعیت">
              <Badge tone={order.status}>{orderLabels[order.status]}</Badge>
            </td>
            <td data-label="تاریخ سفارش">{date(order.createdAt)}</td>
            <More label={`جزئیات سفارش ${orderNo(order.id)}`} open={open} />
          </tr>
        );
      })}
    </Table>
  );
}
function UsersTable({ items }: { items: PartyUser[] }) {
  const { view, show } = useParty();
  return (
    <Table captions={['کاربر', 'وضعیت حساب', 'اشتراک', 'مدت باقی‌مانده', 'تاریخ عضویت']}>
      {items.map((user) => {
        const open = () => show({ kind: 'user', id: user.id });
        const sub = subscription(user, view.now);
        return (
          <tr key={user.id}>
            <td className="row-title">
              <button type="button" className="name-btn" onClick={open}>
                <Identity user={user} detail />
              </button>
            </td>
            <td data-label="وضعیت حساب">
              <Badge tone={user.status}>{statusLabels[user.status]}</Badge>
            </td>
            <td data-label="اشتراک">
              <Badge tone={sub === 'active' ? 'gold' : sub}>{subLabels[sub]}</Badge>
            </td>
            <td data-label="مدت باقی‌مانده">
              {sub === 'active' ? `${fa(remaining(user, view.now))} روز` : '—'}
            </td>
            <td data-label="تاریخ عضویت">{date(user.joinedAt)}</td>
            <More label={`جزئیات کاربر ${user.name}`} open={open} />
          </tr>
        );
      })}
    </Table>
  );
}
function CodesTable({ items }: { items: ActivationCode[] }) {
  const { confirm, notify, users } = useParty();
  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      notify('کد نمونه کپی شد.');
    } catch {
      notify('امکان کپی خودکار نیست؛ کد را انتخاب و کپی کنید.', true);
    }
  }
  return (
    <Table captions={['کد فعال‌سازی', 'مدت اشتراک', 'وضعیت', 'استفاده‌کننده', 'تاریخ ساخت']}>
      {items.map((item) => (
        <tr key={item.id}>
          <td className="row-title">
            <div className="code-text">
              <bdi dir="ltr">{item.code}</bdi>
              <button
                type="button"
                className="icon-btn"
                title="کپی کد"
                aria-label={`کپی ${item.code}`}
                onClick={() => copy(item.code)}
              >
                <Copy />
              </button>
            </div>
          </td>
          <td data-label="مدت اشتراک">{fa(item.days)} روز</td>
          <td data-label="وضعیت">
            <Badge tone={item.usedBy ? 'none' : 'active'}>
              {item.usedBy ? 'استفاده شده' : 'آماده استفاده'}
            </Badge>
          </td>
          <td data-label="استفاده‌کننده">{item.usedBy ? users.get(item.usedBy)?.name : '—'}</td>
          <td data-label="تاریخ ساخت">{date(item.createdAt)}</td>
          <td className="row-tools">
            <button
              type="button"
              className="icon-btn delete-btn"
              title="حذف کد"
              aria-label={`حذف ${item.code}`}
              onClick={() =>
                confirm(
                  { type: 'delete-code', id: item.id },
                  `کد ${item.code} حذف شود؟ این کار قابل بازگشت نیست.`,
                )
              }
            >
              <Trash2 />
            </button>
          </td>
        </tr>
      ))}
    </Table>
  );
}

const searchLabels = {
  users: 'جست‌وجوی نام یا نام کاربری',
  orders: 'جست‌وجوی کاربر یا شماره سفارش',
  codes: 'جست‌وجوی کد فعال‌سازی',
};
const size = 10;
export function Records({
  kind,
  filter = '',
  search = '',
}: {
  kind: keyof typeof searchLabels;
  filter?: string;
  search?: string;
}) {
  const { view, users } = useParty();
  const { data, now } = view;
  const [query, setQuery] = useState(search);
  const [status, setStatus] = useState(kind === 'users' ? '' : filter);
  const [sub, setSub] = useState(kind === 'users' ? filter : '');
  const [sort, setSort] = useState('new');
  const [requested, setPage] = useState(1);
  const order: Record<string, string> = { new: 'جدیدترین', old: 'قدیمی‌ترین' };
  function byId(a: { id: number }, b: { id: number }) {
    return sort === 'old' ? a.id - b.id : b.id - a.id;
  }
  let results: {
    length: number;
    content: (start: number) => ReactNode;
    statuses: Record<string, string>;
  };
  switch (kind) {
    case 'users': {
      order.name = 'نام الفبایی';
      order.expire = 'انقضای نزدیک';
      const found = data.users.filter(
        (user) =>
          (!status || user.status === status) &&
          (!sub || subscription(user, now) === sub) &&
          match(`${user.name} ${user.username}`, query),
      );
      found.sort((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name, 'fa');
        if (sort === 'expire')
          return (
            ((a.expiresAt ?? 0) > now ? (a.expiresAt ?? Infinity) : Infinity) -
            ((b.expiresAt ?? 0) > now ? (b.expiresAt ?? Infinity) : Infinity)
          );
        return byId(a, b);
      });
      results = {
        length: found.length,
        content: (start) => <UsersTable items={found.slice(start, start + size)} />,
        statuses: { '': 'همه حساب‌ها', ...statusLabels },
      };
      break;
    }
    case 'orders': {
      order.high = 'بیشترین مبلغ';
      order.low = 'کمترین مبلغ';
      const found = data.orders
        .filter((item) => {
          const user = users.get(item.userId);
          return (
            (!status || status === item.status) &&
            match(`${orderNo(item.id)} ${user?.name} ${user?.username}`, query)
          );
        })
        .sort((a, b) =>
          sort === 'high' ? b.amount - a.amount : sort === 'low' ? a.amount - b.amount : byId(a, b),
        );
      results = {
        length: found.length,
        content: (start) => <OrdersTable orders={found.slice(start, start + size)} />,
        statuses: { '': 'همه وضعیت‌ها', ...orderLabels },
      };
      break;
    }
    case 'codes': {
      order.days = 'بیشترین مدت';
      const found = data.codes
        .filter(
          (item) => (!status || Boolean(item.usedBy) === (status === 'used')) && match(item.code, query),
        )
        .sort((a, b) => (sort === 'days' ? b.days - a.days : byId(a, b)));
      results = {
        length: found.length,
        content: (start) => <CodesTable items={found.slice(start, start + size)} />,
        statuses: { '': 'همه وضعیت‌ها', ready: 'آماده استفاده', used: 'استفاده شده' },
      };
      break;
    }
  }
  const pages = Math.ceil(results.length / size);
  const page = Math.min(pages, requested);
  const start = (page - 1) * size;
  const change = (update: (value: string) => void) => (value: string) => {
    setPage(1);
    update(value);
  };
  function reset() {
    setPage(1);
    setStatus('');
    setSub('');
    setQuery('');
    setSort('new');
  }
  function switchPage(next: number) {
    setPage(next);
    document.getElementById('party-records')?.scrollIntoView({ block: 'start' });
  }
  return (
    <section className="surface records" id="party-records">
      <div className="filters">
        <SearchField value={query} change={change(setQuery)} placeholder={searchLabels[kind]} />
        <Select
          label="فیلتر وضعیت"
          value={status}
          onChange={change(setStatus)}
          options={results.statuses}
        />
        {kind === 'users' && (
          <Select
            label="فیلتر اشتراک"
            value={sub}
            onChange={change(setSub)}
            options={{ '': 'همه اشتراک‌ها', ...subLabels }}
          />
        )}
        <Select label="مرتب‌سازی" value={sort} onChange={change(setSort)} options={order} />
      </div>
      {results.length === 0 ? (
        <Empty reset={reset} />
      ) : (
        <>
          {results.content(start)}
          <div className="pagination">
            <span>
              {fa(start + 1)} تا {fa(Math.min(results.length, start + size))} از {fa(results.length)}{' '}
              مورد
            </span>
            <div>
              <button
                type="button"
                className="icon-btn"
                aria-label="صفحه قبل"
                disabled={page === 1}
                onClick={() => switchPage(page - 1)}
              >
                <ChevronRight />
              </button>
              <span>
                {fa(page)} از {fa(pages)}
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label="صفحه بعد"
                disabled={page === pages}
                onClick={() => switchPage(page + 1)}
              >
                <ChevronLeft />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
