import {
  Box,
  ChartPie,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Layers,
  PanelsTopLeft,
  PartyPopper,
  Store,
} from 'lucide-react';
import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { Project } from '../core/manifest';

export const icons = {
  box: Box,
  chart: ChartPie,
  globe: Globe2,
  layers: Layers,
  panels: PanelsTopLeft,
  party: PartyPopper,
  store: Store,
};

export function ProjectTabs({
  items,
  selected,
  select,
}: {
  items: Project[];
  selected: string;
  select: (id: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    function measure() {
      if (!el) return;
      const position = Math.abs(el.scrollLeft);
      setEdges({ start: position > 2, end: position + el.clientWidth < el.scrollWidth - 2 });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    el.addEventListener('scroll', measure);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, []);
  useEffect(() => {
    document.getElementById(`tab-${selected}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selected]);

  function navigate(event: KeyboardEvent, index: number) {
    const moves: Record<string, number> = {
      ArrowLeft: index + 1,
      ArrowRight: index - 1,
      Home: 0,
      End: items.length - 1,
    };
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    const next = items[(moves[event.key] + items.length) % items.length];
    document.getElementById(`tab-${next.id}`)?.focus();
    select(next.id);
  }
  return (
    <div className="project-tabs">
      {(edges.start || edges.end) && (
        <button
          type="button"
          className="icon-btn scroll-btn"
          aria-label="پیمایش به راست"
          disabled={!edges.start}
          onClick={() => list.current?.scrollBy({ left: 210, behavior: 'smooth' })}
        >
          <ChevronRight />
        </button>
      )}
      <div ref={list} role="tablist" aria-label="برنامه‌ها" className="tab-strip">
        {items.map((item, index) => {
          const Icon = icons[item.icon];
          const active = item.id === selected;
          return (
            <button
              type="button"
              key={item.id}
              role="tab"
              id={`tab-${item.id}`}
              aria-controls={`panel-${item.id}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              style={{ '--accent': item.color } as CSSProperties}
              onClick={() => select(item.id)}
              onKeyDown={(e) => navigate(e, index)}
            >
              <Icon aria-hidden="true" />
              <bdi dir="auto">{item.name}</bdi>
            </button>
          );
        })}
      </div>
      {(edges.start || edges.end) && (
        <button
          type="button"
          className="icon-btn scroll-btn"
          aria-label="پیمایش به چپ"
          disabled={!edges.end}
          onClick={() => list.current?.scrollBy({ left: -210, behavior: 'smooth' })}
        >
          <ChevronLeft />
        </button>
      )}
    </div>
  );
}
