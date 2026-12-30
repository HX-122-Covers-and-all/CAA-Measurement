import { Search } from 'lucide-react';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <label className="relative h-10 min-w-[220px] flex-1">
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="pointer-events-none absolute top-3 left-3 size-4 text-ink-muted" />
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="size-full rounded-md border border-rule bg-white pr-3 pl-9 text-sm text-ink outline-none placeholder:text-[#6d6e71] focus:border-brand focus:ring-3 focus:ring-brand/15"
      />
    </label>
  );
}
