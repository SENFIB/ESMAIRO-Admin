import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ShoppingBag,
  UsersRound,
  Wallet,
} from 'lucide-react';
import { type CSSProperties, useId, useMemo, useState } from 'react';
import { day, fa, fraction, money } from './format';
import { OrdersTable } from './Lists';
import { linePath, type Report, report } from './report';
import { Select } from './Shared';
import { useParty } from './state';
import './dashboard.css';

const stats = {
  users: { label: 'کل کاربران', icon: UsersRound, color: 'gold', trend: 'ثبت‌نام' },
  active: { label: 'اشتراک‌های فعال', icon: BadgeCheck, color: 'green', trend: 'ثبت‌نام با اشتراک فعال' },
  orders: { label: 'کل سفارش‌ها', icon: ShoppingBag, color: 'purple', trend: 'سفارش' },
  sales: { label: 'فروش کل', icon: Wallet, color: 'blue', trend: 'فروش' },
};

function Sparkline({ values }: { values: number[] }) {
  const id = useId();
  const path = linePath(values, 48, Math.min(...values), Math.max(...values));
  return (
    <svg className="sparkline" viewBox="-4 -4 608 72" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.26" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L600 68 H0 Z`} fill={`url(#${id})`} />
      <path
        d={path}
        fill="none"
        vectorEffect="non-scaling-stroke"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Stat({ item }: { item: Report['stats'][number] }) {
  const { key, values, total, growth } = item;
  const { icon: Icon, color, label, trend } = stats[key];
  const positive = (growth ?? 0) >= 0;
  const Arrow = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <article className={`surface stat-card stat-${color}`}>
      <div className="stat-heading">
        <span>
          <Icon size={21} />
        </span>
        <h2>{label}</h2>
      </div>
      <p className={`stat-amount${key === 'sales' ? ' sales' : ''}`}>
        <bdi>{fa(total)}</bdi>
        {key === 'sales' && <small>تومان</small>}
      </p>
      <div className="stat-foot" title={`تغییر ${trend} در هفت روز اخیر نسبت به هفت روز قبل`}>
        <span className={`stat-trend ${positive ? 'up' : 'down'}`}>
          <Arrow size={16} />
          {growth === null ? '—' : `${fraction(Math.abs(growth))}٪`}
        </span>
        <span>هفته اخیر</span>
      </div>
      <Sparkline values={values} />
    </article>
  );
}

function SalesChart({ buckets }: { buckets: Report['buckets'] }) {
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const points = buckets.slice(-range);
  const values = points.map((item) => item.sales);
  const step = Math.max(1, Math.ceil(Math.max(...values) / 4_000_000));
  const high = 4 * step * 1_000_000;
  const ticks = [4, 3, 2, 1, 0];
  const path = linePath(values, 200, 0, high);
  const index = Math.min(hover ?? range - 1, range - 1);
  const point = points[index];
  const x = (index / (range - 1)) * 100;
  const y = 100 - (point.sales / high) * 100;
  return (
    <section className="surface sales-chart">
      <div className="card-heading">
        <h2>
          روند فروش <span className="chart-unit">(میلیون تومان)</span>
        </h2>
        <Select
          label="بازه زمانی نمودار فروش"
          value={String(range)}
          options={{ '7': '۷ روز اخیر', '14': '۱۴ روز اخیر', '30': '۳۰ روز اخیر', '90': '۹۰ روز اخیر' }}
          onChange={(value) => {
            setRange(Number(value));
            setHover(null);
          }}
        />
      </div>
      <div className="plot" dir="ltr">
        {ticks.map((n) => (
          <div className="grid-line" key={n} style={{ top: `${100 - n * 25}%` }}>
            <span>{fa(n * step)}</span>
          </div>
        ))}
        <svg className="sales-line" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".32" />
              <stop offset=".62" stopColor="currentColor" stopOpacity=".12" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path d={`${path} L600 200 H0 Z`} fill={`url(#${id})`} />
          <path
            d={path}
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        </svg>
        <span
          className={`chart-marker${hover !== null ? ' showing' : ''}`}
          style={{ left: `${x}%`, top: `${y}%` }}
        />
        {hover !== null && (
          <div
            className="chart-tooltip"
            dir="rtl"
            style={{
              left: `clamp(68px, ${x}%, 100% - 68px)`,
              top: `${y}%`,
              transform: `translate(-50%,${y < 35 ? '15px' : 'calc(-100% - 15px)'})`,
            }}
          >
            <small>{day(point.date)}</small>
            <strong>{money(point.sales)}</strong>
          </div>
        )}
        <div className="x-axis" dir="ltr">
          {Array.from({ length: 7 }, (_, i) => points[Math.round(((range - 1) * i) / 6)]).map((p) => (
            <span dir="rtl" key={p.date}>
              {day(p.date)}
            </span>
          ))}
        </div>
        <input
          className="chart-control"
          type="range"
          min="0"
          max={range - 1}
          value={index}
          aria-label="فروش هر روز"
          aria-valuetext={`${day(point.date)}، ${money(point.sales)}`}
          onChange={(e) => setHover(Number(e.target.value))}
          onFocus={() => setHover(index)}
          onBlur={() => setHover(null)}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * (range - 1))));
          }}
          onPointerLeave={() => setHover(null)}
        />
      </div>
    </section>
  );
}

function Donut({ parts }: { parts: Report['distribution'] }) {
  const { view, navigate } = useParty();
  const [focused, setFocused] = useState<string | null>(null);
  const selected = parts.find((p) => p.key === focused);
  const colors = ['#edc16b', '#a98af3', '#565f71'];
  return (
    <section className="surface donut-card">
      <div className="card-heading">
        <h2>وضعیت اشتراک‌ها</h2>
        <button
          className="icon-btn"
          aria-label="نمایش همه کاربران"
          onClick={() => navigate('users')}
          type="button"
        >
          <ChevronLeft />
        </button>
      </div>
      <div className="donut-content">
        <div className="donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {parts.map((part, i) => {
              const previous = parts.slice(0, i).reduce((sum, p) => sum + p.percent, 0);
              return (
                <circle
                  key={part.key}
                  cx="60"
                  cy="60"
                  r="51"
                  fill="none"
                  strokeWidth="13"
                  stroke={colors[i]}
                  pathLength={100}
                  strokeDasharray={`${Math.max(0, part.percent - 0.8)} 100`}
                  strokeDashoffset={-previous - 0.4}
                  transform="rotate(-90 60 60)"
                  opacity={!focused || part.key === focused ? 1 : 0.32}
                />
              );
            })}
          </svg>
          <div>
            <strong>{fa(selected?.value ?? view.data.users.length)}</strong>
            <span>{selected?.label ?? 'کل کاربران'}</span>
          </div>
        </div>
        <div className="donut-legend">
          {parts.map((part, i) => (
            <button
              key={part.key}
              type="button"
              style={{ '--dot': colors[i] } as CSSProperties}
              onPointerEnter={() => setFocused(part.key)}
              onPointerLeave={() => setFocused(null)}
              onFocus={() => setFocused(part.key)}
              onBlur={() => setFocused(null)}
              onClick={() => navigate('users', part.key)}
            >
              <span>{part.label}</span>
              <strong>{fa(part.value)}</strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Dashboard() {
  const { view, navigate } = useParty();
  const summary = useMemo(() => report(view), [view]);
  return (
    <div className="dashboard">
      <div className="stats-strip">
        {summary.stats.map((item) => (
          <Stat key={item.key} item={item} />
        ))}
      </div>
      <div className="chart-row">
        <SalesChart buckets={summary.buckets} />
        <Donut parts={summary.distribution} />
      </div>
      <section className="surface latest">
        <div className="card-heading">
          <h2>آخرین سفارش‌ها</h2>
          <button type="button" className="text-button" onClick={() => navigate('orders')}>
            مشاهده همه <ArrowLeft />
          </button>
        </div>
        <OrdersTable orders={view.data.orders.slice(0, 5)} />
      </section>
    </div>
  );
}
