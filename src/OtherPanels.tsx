import { ChevronDown, ExternalLink, FlaskConical, Globe2, PanelsTopLeft, Unplug } from 'lucide-react';
import type { Project } from '../core/manifest';
import { icons } from './ProjectTabs';

export function Pending({ project }: { project: Project }) {
  const Icon = icons[project.icon];
  return (
    <div className="pending">
      <div className="surface pending-content">
        <span className="pending-icon">
          <Icon size={36} />
        </span>
        <div className="inline-center">
          <h1>{project.name}</h1>
          <span className="sample">
            <FlaskConical size={14} /> آزمایشی
          </span>
        </div>
        <p>اطلاعات اتصال این برنامه هنوز تنظیم نشده است</p>
        <details>
          <summary>
            راهنمای اتصال <ChevronDown size={17} />
          </summary>
          <p>
            <Globe2 /> اگر این برنامه پنل وب دارد، نشانی HTTPS و وضعیت مجوز نمایش آن را در مانیفست پروژه
            تعیین کنید.
          </p>
          <p>
            <PanelsTopLeft /> برای ساخت رابط اختصاصی، قرارداد API و روش ورود مستقل این برنامه را در
            اختیار توسعه‌دهنده قرار دهید.
          </p>
        </details>
      </div>
    </div>
  );
}

export function WebPanel({ project }: { project: Extract<Project, { kind: 'web' }> }) {
  const local = new URL(project.url).origin === location.origin;
  if (local)
    return (
      <div className="pending">
        <p className="inline-center">
          <Unplug /> مبدأ این پنل باید از مرکز مدیریت جدا باشد.
        </p>
      </div>
    );
  return (
    <div className="web-panel">
      <div className="web-toolbar">
        <p>
          {project.embed
            ? 'اگر نمایش یا ورود در اینجا ممکن نیست، پنل را جداگانه باز کنید.'
            : 'برای ورود مستقل، پنل را در سایت خودش باز کنید.'}
        </p>
        <a
          className="btn primary"
          href={project.url}
          rel="noopener noreferrer"
          target="_blank"
          referrerPolicy="no-referrer"
        >
          <ExternalLink />
          باز کردن در برگهٔ جدا
        </a>
      </div>
      {project.embed && (
        <iframe
          title={project.name}
          src={project.url}
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-forms"
        />
      )}
    </div>
  );
}
