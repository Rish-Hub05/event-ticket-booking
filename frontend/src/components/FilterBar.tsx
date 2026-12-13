import { useState } from 'react';
import { CATEGORIES, type EventFilters } from '../api/types';
import { categoryStyle } from '../lib/format';

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

export const hasActiveFilters = (filters: EventFilters) => Object.values(filters).some((v) => v !== undefined && v !== '');

/** Name search and category chips are always visible; venue, dates and price sit behind "More filters". */
export function FilterBar({ filters, onChange }: FilterBarProps) {
  const [expanded, setExpanded] = useState(() => Boolean(filters.venue || filters.from || filters.to || filters.minPrice || filters.maxPrice));
  const set = (key: keyof EventFilters) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...filters, [key]: e.target.value });

  return (
    <section aria-label="Search and filter events" className="mb-8 space-y-4">
      <div className="flex flex-wrap gap-3">
        <label htmlFor="search-name" className="sr-only">
          Search events by name
        </label>
        <input
          id="search-name"
          type="search"
          placeholder="Search events by name"
          className="field min-w-0 flex-1 basis-64 py-3 text-base"
          value={filters.name ?? ''}
          onChange={set('name')}
        />
        <button type="button" className="btn btn-quiet" aria-expanded={expanded} aria-controls="more-filters" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Fewer filters' : 'More filters'}
        </button>
        {hasActiveFilters(filters) && (
          <button type="button" className="btn btn-quiet" onClick={() => onChange({})}>
            Clear all
          </button>
        )}
      </div>

      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        {[{ value: '' as const, label: 'All' }, ...CATEGORIES.map((c) => ({ value: c, label: categoryStyle[c].label }))].map(({ value, label }) => {
          const active = (filters.category ?? '') === value;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...filters, category: value })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                active ? 'bg-ink text-white' : 'bg-white text-ink-soft ring-1 ring-line hover:ring-ink-soft'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {expanded && (
        <div id="more-filters" className="grid gap-4 rounded-2xl bg-white p-4 ring-1 ring-line sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <label htmlFor="f-venue" className="field-label">
              Venue
            </label>
            <input id="f-venue" className="field" placeholder="City or venue" value={filters.venue ?? ''} onChange={set('venue')} />
          </div>
          <div>
            <label htmlFor="f-from" className="field-label">
              From date
            </label>
            <input id="f-from" type="date" className="field" value={filters.from ?? ''} onChange={set('from')} />
          </div>
          <div>
            <label htmlFor="f-to" className="field-label">
              To date
            </label>
            <input id="f-to" type="date" className="field" value={filters.to ?? ''} onChange={set('to')} />
          </div>
          <div>
            <label htmlFor="f-min" className="field-label">
              Min price (₹)
            </label>
            <input id="f-min" type="number" min={0} inputMode="numeric" className="field" value={filters.minPrice ?? ''} onChange={set('minPrice')} />
          </div>
          <div>
            <label htmlFor="f-max" className="field-label">
              Max price (₹)
            </label>
            <input id="f-max" type="number" min={0} inputMode="numeric" className="field" value={filters.maxPrice ?? ''} onChange={set('maxPrice')} />
          </div>
        </div>
      )}
    </section>
  );
}
