'use client';

interface FilterRowProps {
  label: string;
  options: string[];
  activeOption: string;
  onChange: (option: string) => void;
}

export function FilterRow({ label, options, activeOption, onChange }: FilterRowProps) {
  return (
    <div className="flex items-start gap-4 py-2.5 border-b border-border/10 text-sm">
      <div className="w-20 flex-shrink-0 pt-1 font-semibold text-muted-foreground">{label}</div>
      <div className="flex flex-1 flex-wrap gap-1.5">
        <button
          onClick={() => onChange('All')}
          className={`px-3.5 py-1 rounded-full whitespace-nowrap transition-all duration-200 text-xs font-medium ${
            activeOption === 'All'
              ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
              : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
          }`}
          aria-pressed={activeOption === 'All'}
        >
          All
        </button>
        {options.map(option => (
          <button
            key={option}
            onClick={() => onChange(option)}
            className={`px-3.5 py-1 rounded-full whitespace-nowrap transition-all duration-200 text-xs font-medium ${
              activeOption === option
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
            }`}
            aria-pressed={activeOption === option}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
