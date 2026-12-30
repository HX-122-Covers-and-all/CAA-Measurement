import { ANY_DATE, customDateLabel, customDates, type DateFilter, type DatePreset } from '@/utils/dateFilter';
import { FilterMenu } from './FilterMenu';

interface DateFilterMenuProps {
  name: string;
  todayLabel: string;
  value: DateFilter;
  onChange: (value: DateFilter) => void;
  className?: string;
}

const INPUT =
  'h-[34px] w-full rounded-md border border-rule px-1.5 text-xs font-medium text-ink outline-none focus:border-brand focus:ring-3 focus:ring-brand/15';

export function DateFilterMenu({ name, todayLabel, value, onChange, className }: DateFilterMenuProps) {
  const options: { value: DatePreset; label: string }[] = [
    { value: 'all', label: 'Any date' },
    { value: 'today', label: todayLabel },
    { value: 'week', label: 'Last 7 days' },
    { value: 'month', label: 'Last 30 days' },
    { value: 'quarter', label: 'Last 90 days' },
  ];

  return (
    <FilterMenu
      name={name}
      value={value.preset}
      options={options}
      onChange={(preset) => onChange({ ...ANY_DATE, preset })}
      label={value.preset === 'custom' ? customDateLabel(value) : undefined}
      className={className}
    >
      <div className="mt-1.5 grid grid-cols-2 gap-2 border-t border-rule-soft px-2 pt-2.5 pb-1.5">
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-ink-muted">
          From
          <input
            type="date"
            value={value.from}
            onChange={(event) => onChange(customDates(event.target.value, value.to))}
            className={INPUT}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-ink-muted">
          To
          <input
            type="date"
            value={value.to}
            onChange={(event) => onChange(customDates(value.from, event.target.value))}
            className={INPUT}
          />
        </label>
      </div>
    </FilterMenu>
  );
}
