import { useMemo, useState } from 'react';
import { moduleClient } from '../../core/client';
import type { PanelProps } from '../../core/panel';
import type { DemoAction, DemoLogin, DemoView } from './contract';

export default function Panel({ project }: PanelProps) {
  const api = useMemo(() => moduleClient<DemoView, DemoLogin, DemoAction>(project), [project]);
  const [view, setView] = useState<DemoView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function request(action: () => Promise<DemoView>) {
    setBusy(true);
    setError(false);
    try {
      setView(await action());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="pending">
      <div className="surface pending-content">
        <h1>{project.name}</h1>
        <span className="sample">آزمایشی · دادهٔ نمونه</span>
        {view?.signedIn ? (
          <>
            <p>شمارنده: {view.count.toLocaleString('fa-IR')}</p>
            <button
              className="btn primary"
              type="button"
              disabled={busy}
              onClick={() => request(() => api.act({ type: 'increment' }))}
            >
              افزایش شمارنده
            </button>
            <button className="btn" type="button" disabled={busy} onClick={() => request(api.logout)}>
              خروج از این ماژول
            </button>
          </>
        ) : (
          <button
            className="btn primary"
            type="button"
            disabled={busy}
            onClick={() => request(() => api.login({ practice: true }))}
          >
            ورود آزمایشی
          </button>
        )}
        {error && <p role="alert">عملیات انجام نشد. دوباره تلاش کنید.</p>}
      </div>
    </div>
  );
}
