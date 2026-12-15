export interface AgendaFilters {
  onlyAvailable: boolean;
  horizonInDays: number;
}

interface AgendaFiltersBarProps {
  value: AgendaFilters;
  onChange: (value: AgendaFilters) => void;
}

const HORIZONS = [7, 14];

/**
 * L'agenda complet représente plus d'une centaine de créneaux : sans filtre,
 * choisir une heure demande de faire défiler dix écrans.
 */
export function AgendaFiltersBar({ value, onChange }: AgendaFiltersBarProps) {
  return (
    <div className="filters">
      <div className="filter-group" role="group" aria-label="Disponibilité">
        <button
          type="button"
          className="filter"
          aria-pressed={!value.onlyAvailable}
          onClick={() => onChange({ ...value, onlyAvailable: false })}
        >
          Tous
        </button>
        <button
          type="button"
          className="filter"
          aria-pressed={value.onlyAvailable}
          onClick={() => onChange({ ...value, onlyAvailable: true })}
        >
          Libres uniquement
        </button>
      </div>

      <div className="filter-group" role="group" aria-label="Horizon de consultation">
        {HORIZONS.map((days) => (
          <button
            key={days}
            type="button"
            className="filter"
            aria-pressed={value.horizonInDays === days}
            onClick={() => onChange({ ...value, horizonInDays: days })}
          >
            {days} jours
          </button>
        ))}
      </div>
    </div>
  );
}
