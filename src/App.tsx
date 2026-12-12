import { Moon, Sun } from 'lucide-react';
import { type ComponentType, useState } from 'react';
import type { PanelProps } from '../core/panel';
import { projects } from '../core/registry';
import { Pending, WebPanel } from './OtherPanels';
import { ProjectTabs } from './ProjectTabs';

const panels = import.meta.glob<ComponentType<PanelProps>>('../projects/*/Panel.tsx', {
  eager: true,
  import: 'default',
});

export function App() {
  const [selected, setSelected] = useState(projects[0].id);
  const [visited, setVisited] = useState(() => new Set([selected]));
  const [light, setLight] = useState(false);
  const [toolbar, setToolbar] = useState<HTMLDivElement | null>(null);
  const [mobileMenu, setMobileMenu] = useState<HTMLDivElement | null>(null);
  const themeLabel = light ? 'تغییر به تم تیره' : 'تغییر به تم روشن';
  function choose(id: string) {
    setVisited((prev) => new Set(prev).add(id));
    setSelected(id);
  }
  return (
    <div
      className="hub"
      data-theme={light ? 'light' : 'dark'}
      data-native-demo={import.meta.env.VITE_NATIVE_MOCK === 'true' ? 'true' : 'false'}
    >
      <header className="appbar">
        <div className="brand-wrap">
          <div ref={setMobileMenu} className="mobile-menu" />
          <div className="brand">
            <img src="/mark.svg" alt="" width="41" height="39" />
            <span dir="ltr">
              ESMAIRO <strong>Admin</strong>
            </span>
          </div>
        </div>
        <ProjectTabs items={projects} selected={selected} select={choose} />
        <div className="toolbar" ref={setToolbar}>
          <button
            type="button"
            className="icon-btn theme-button"
            onClick={() => setLight(!light)}
            title={themeLabel}
            aria-label={themeLabel}
          >
            {light ? <Moon /> : <Sun />}
          </button>
        </div>
      </header>
      {projects.map((project) => {
        const active = selected === project.id;
        const Panel = panels[`../projects/${project.id}/Panel.tsx`];
        return (
          <section
            role="tabpanel"
            className="panel-host"
            key={project.id}
            id={`panel-${project.id}`}
            aria-labelledby={`tab-${project.id}`}
            hidden={!active}
          >
            {visited.has(project.id) &&
              (project.kind === 'web' ? (
                <WebPanel project={project} />
              ) : project.kind === 'pending' ? (
                <Pending project={project} />
              ) : (
                <Panel
                  project={project}
                  active={active}
                  toolbar={active ? toolbar : null}
                  mobileMenu={active ? mobileMenu : null}
                />
              ))}
          </section>
        );
      })}
    </div>
  );
}
