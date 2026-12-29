interface SearchExamplesProps {
  onExample: (query: string) => void;
}

const SEARCH_EXAMPLES = [
  { label: "Registered name", value: "Bluepeak Infra India Limited" },
  { label: "Previous name", value: "Everline Foods Pvt Ltd" },
  { label: "Company number", value: "U63241UP2023PTC100000" },
] as const;

export function SearchExamples({ onExample }: SearchExamplesProps) {
  return (
    <div className="search-examples-block">
      <p className="search-examples__label">Try an example</p>
      <div className="search-examples" aria-label="Search examples">
        {SEARCH_EXAMPLES.map((example) => (
          <button
            type="button"
            key={example.label}
            onClick={() => onExample(example.value)}
          >
            <span>{example.label}</span>
            {example.value}
          </button>
        ))}
      </div>
    </div>
  );
}
