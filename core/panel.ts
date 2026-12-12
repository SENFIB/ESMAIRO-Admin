import type { ModuleProject } from './manifest';

export interface PanelProps {
  project: ModuleProject;
  active: boolean;
  /** Slots are only available to the currently active panel. */
  toolbar: HTMLElement | null;
  mobileMenu: HTMLElement | null;
}
