import React, { forwardRef, useEffect, useState } from 'react';
import type {
  BlockData,
  BlockDefinition,
  BlockRendererProps,
  ContentBlockItemProps,
  ThemeDefinition,
} from '@/packages/survey-form-package/src/types';
import { Input } from '@/packages/survey-form-package/src/components/ui/input';
import { Label } from '@/packages/survey-form-package/src/components/ui/label';
import { Textarea } from '@/packages/survey-form-package/src/components/ui/textarea';
import { Button } from '@/packages/survey-form-package/src/components/ui/button';
import { Card } from '@/packages/survey-form-package/src/components/ui/card';
import { CirclePlus, CircleX, Plus, Search, X } from 'lucide-react';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import { themes } from '@/packages/survey-form-package/src/themes';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';

interface MedicationOption {
  id: string;
  label: string;
  value: string;
  dose?: string;
  frequency?: string;
}

type DetailField = 'dose' | 'frequency';

const OTHER_FREQUENCY = 'Other';
const FREQUENCY_OPTIONS = ['1x daily', '2x daily', 'As needed', OTHER_FREQUENCY];

// "Other" opens a text box; the typed frequency is saved in its place. Until something is typed the
// frequency stays "Other", which doesn't count as answered.
const isOtherFrequency = (frequency?: string): boolean =>
  !!frequency && !FREQUENCY_OPTIONS.slice(0, -1).includes(frequency);
const hasFrequency = (frequency?: string): boolean =>
  !!frequency && frequency !== OTHER_FREQUENCY;

// Each answer stays one readable line per medication: "Metformin — 500 mg, Twice a day".
const DETAIL_SEPARATOR = ' — ';

const formatMedication = (option: MedicationOption): string => {
  const dose = (option.dose ?? '').trim();
  const frequency = (option.frequency ?? '').trim();
  return dose || frequency
    ? `${option.label}${DETAIL_SEPARATOR}${dose}, ${frequency}`
    : option.label;
};

const parseMedication = (
  text: string,
): { name: string; dose: string; frequency: string } => {
  const at = text.indexOf(DETAIL_SEPARATOR);
  if (at < 0) return { name: text, dose: '', frequency: '' };
  const details = text.slice(at + DETAIL_SEPARATOR.length);
  const comma = details.lastIndexOf(', ');
  return comma < 0
    ? { name: text.slice(0, at), dose: details.trim(), frequency: '' }
    : {
        name: text.slice(0, at),
        dose: details.slice(0, comma).trim(),
        frequency: details.slice(comma + 2).trim(),
      };
};

interface MedicationSearchUiProps {
  label?: string;
  description?: string;
  options: MedicationOption[];
  selectedOptions: MedicationOption[];
  error?: string;
  disabled?: boolean;
  theme: ThemeDefinition;
  searchLabel?: string;
  optionLimit?: number;
  lookup?: NameLookup | null;
  defaultSearchOpen?: boolean;
  onSelectOption?: (option: MedicationOption) => void;
  onRemoveOption?: (option: MedicationOption) => void;
  onAddCustomMedication?: (option: MedicationOption) => void;
  askDetails?: boolean;
  onDetailChange?: (option: MedicationOption, field: DetailField, value: string) => void;
}

const DEFAULT_SEARCH_LABEL = 'Search Medication';
const DEFAULT_FIELD_NAME = 'medicationSearch';
// The National Library of Medicine's RxTerms search: every US prescription drug by brand and generic name,
// free, no key, open to browser calls. Only the typed text is sent.
const DRUG_LOOKUP_URL = 'https://clinicaltables.nlm.nih.gov/api/rxterms/v3/search';
const DRUG_LOOKUP_DELAY_MS = 250;
const DRUG_LOOKUP_TIMEOUT_MS = 4000;
const MAX_LIST_MATCHES = 5;
const MAX_RESULTS = 8;

// RxTerms writes brands in capitals and some generics in tall-man letters (hydroCHLOROthiazide); show them
// as ordinary names. Words with two or more capitals become capitalised lower case.
const tidyDrugName = (name: string): string =>
  name.replace(/[A-Za-z]+/g, (word) =>
    (word.match(/[A-Z]/g) || []).length > 1
      ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      : word,
  );

// The names a medication goes by, for spotting the same drug in both lists: "Losartan (Cozaar)" gives
// losartan and cozaar; "Losartan (Oral Pill)" gives losartan.
const drugNameKeys = (label: string): string[] => {
  const match = label.toLowerCase().match(/^([^(]+?)\s*(?:\((.*)\))?$/);
  if (!match) return [label.toLowerCase()];
  return [match[1], ...(match[2] || '').split(',')]
    .map((key) => key.trim())
    .filter(Boolean);
};

// Finds medication names for the typed text. Each source returns [] when it fails, so the others carry on.
type NameLookup = (term: string, signal: AbortSignal) => Promise<string[]>;

const searchRxTerms: NameLookup = async (term, signal) => {
  try {
    const url = `${DRUG_LOOKUP_URL}?maxList=${MAX_RESULTS}&terms=${encodeURIComponent(term)}`;
    const response = await fetch(url, { signal });
    const body = await response.json();
    return Array.isArray(body?.[1])
      ? body[1].map((name: unknown) => tidyDrugName(String(name)))
      : [];
  } catch {
    return [];
  }
};

// The enrollment's UniEMR drug catalog (the clinic's own medications), when the page provides it.
const catalogSearch = (enrollment: any): NameLookup | null =>
  typeof enrollment?.searchDrugs === 'function'
    ? async (term, signal) => {
        try {
          const drugs = await enrollment.searchDrugs(term, { limit: MAX_RESULTS, signal });
          return (Array.isArray(drugs) ? drugs : [])
            .map((drug: any) => String(drug?.display_name || drug?.attributes?.display_name || '').trim())
            .filter(Boolean);
        } catch {
          return [];
        }
      }
    : null;

// Asks every source at once and keeps the first spelling of each name.
const combineLookups = (sources: (NameLookup | null)[]): NameLookup | null => {
  const active = sources.filter((source): source is NameLookup => Boolean(source));
  if (active.length === 0) return null;
  return async (term, signal) => {
    const lists = await Promise.all(active.map((source) => source(term, signal)));
    const seen = new Set<string>();
    return lists.flat().filter((name) => {
      const key = name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
};

// Searches after a short pause in typing. Returns [] while waiting, when there is no lookup, or when
// it fails, so the block's own list carries on alone.
const useDrugLookup = (query: string, lookup: NameLookup | null | undefined) => {
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = query.trim();
    setResults([]);
    if (!lookup || term.length < 2) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let cancelled = false;
    const controller = new AbortController();
    const delayId = window.setTimeout(async () => {
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        DRUG_LOOKUP_TIMEOUT_MS,
      );
      const names = await lookup(term, controller.signal).catch(() => []);
      window.clearTimeout(timeoutId);
      if (cancelled) return;
      setResults(names);
      setLoading(false);
    }, DRUG_LOOKUP_DELAY_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(delayId);
      controller.abort();
    };
  }, [query, lookup]);

  return { results, loading };
};
const DEFAULT_MEDICATION_OPTION_ENTRIES = [
  ['Acetaminophen (Tylenol)', 'acetaminophen'],
  ['Albuterol (ProAir, Ventolin)', 'albuterol'],
  ['Alprazolam (Xanax)', 'alprazolam'],
  ['Amlodipine (Norvasc)', 'amlodipine'],
  ['Amoxicillin', 'amoxicillin'],
  ['Apixaban (Eliquis)', 'apixaban'],
  ['Aspirin (Bayer, Excedrin)', 'aspirin'],
  ['Atorvastatin (Lipitor)', 'atorvastatin'],
  ['Azithromycin (Zithromax)', 'azithromycin'],
  ['Bupropion (Wellbutrin)', 'bupropion'],
  ['Calcium (Caltrate, Viactiv)', 'calcium'],
  ['Cetirizine (Zyrtec)', 'cetirizine'],
  ['Citalopram (Celexa)', 'citalopram'],
  ['Clindamycin', 'clindamycin'],
  ['Clonazepam (Klonopin)', 'clonazepam'],
  ['Clopidogrel (Plavix)', 'clopidogrel'],
  ['Cyclobenzaprine (Flexeril)', 'cyclobenzaprine'],
  ['Dextromethorphan (found in many OTC cough medicines)', 'dextromethorphan'],
  ['Diphenhydramine (Benadryl)', 'diphenhydramine'],
  ['Duloxetine (Cymbalta)', 'duloxetine'],
  ['Erythromycin', 'erythromycin'],
  ['Escitalopram (Lexapro)', 'escitalopram'],
  ['Esomeprazole (Nexium)', 'esomeprazole'],
  ['Fexofenadine (Allegra)', 'fexofenadine'],
  ['Finasteride (Proscar, Propecia)', 'finasteride'],
  ['Fish Oil (Lovaza, Omacor)', 'fish-oil'],
  ['Fluconazole (Diflucan)', 'fluconazole'],
  ['Fluticasone (Flonase, Flovent)', 'fluticasone'],
  ['Gabapentin (Neurontin)', 'gabapentin'],
  ['Hydrochlorothiazide', 'hydrochlorothiazide'],
  ['Hydroxyzine (Atarax, Vistaril)', 'hydroxyzine'],
  ['Ibuprofen (Advil, Motrin)', 'ibuprofen'],
  ['Insulin Glargine (Lantus, Basaglar)', 'insulin-glargine'],
  ['Levothyroxine (Synthroid, Levoxyl)', 'levothyroxine'],
  ['Lisinopril (Prinivil, Zestril)', 'lisinopril'],
  ['Lorazepam (Ativan)', 'lorazepam'],
  ['Loratadine (Claritin)', 'loratadine'],
  ['Losartan (Cozaar)', 'losartan'],
  ['Magnesium (Mag-Ox, Mag-Tab SR)', 'magnesium'],
  ['Meloxicam (Mobic)', 'meloxicam'],
  ['Metformin (Glucophage)', 'metformin'],
  ['Metoprolol (Lopressor, Toprol XL)', 'metoprolol'],
  ['Mometasone (Nasonex)', 'mometasone'],
  ['Montelukast (Singulair)', 'montelukast'],
  ['Naproxen (Aleve)', 'naproxen'],
  ['Omeprazole (Prilosec)', 'omeprazole'],
  ['Ondansetron (Zofran)', 'ondansetron'],
  ['Pantoprazole (Protonix)', 'pantoprazole'],
  ['Pravastatin (Pravachol)', 'pravastatin'],
  ['Probiotics (Culturelle, Align)', 'probiotics'],
  ['Pseudoephedrine (Sudafed)', 'pseudoephedrine'],
  ['Quetiapine (Seroquel)', 'quetiapine'],
  ['Ranitidine (Zantac)', 'ranitidine'],
  ['Rosuvastatin (Crestor)', 'rosuvastatin'],
  ['Sertraline (Zoloft)', 'sertraline'],
  ['Sildenafil (Viagra)', 'sildenafil'],
  ['Simvastatin (Zocor)', 'simvastatin'],
  ['Tadalafil (Cialis)', 'tadalafil'],
  ['Tiotropium (Spiriva)', 'tiotropium'],
  ['Tramadol', 'tramadol'],
  ['Trazodone', 'trazodone'],
  ['Valacyclovir (Valtrex)', 'valacyclovir'],
  ['Venlafaxine (Effexor)', 'venlafaxine'],
  ['Vitamin D (D3, Calcitriol)', 'vitamin-d'],
  ['Warfarin (Coumadin)', 'warfarin'],
  ['Zinc (Cold-Eeze, Zicam)', 'zinc'],
] as const;

const DEFAULT_MEDICATION_OPTIONS: MedicationOption[] =
  DEFAULT_MEDICATION_OPTION_ENTRIES.map(([label, value], index) => ({
    id: `medication-option-${index + 1}`,
    label,
    value,
  }));

const createDefaultMedicationOptions = (): MedicationOption[] =>
  DEFAULT_MEDICATION_OPTIONS.map((option) => ({ ...option }));

const getNextMedicationOptionId = (options: MedicationOption[]): string => {
  const maxNumericId = options.reduce((maxValue, option) => {
    const match = option.id.match(/(\d+)$/);
    if (!match) return maxValue;

    const parsedValue = Number(match[1]);
    return Number.isNaN(parsedValue)
      ? maxValue
      : Math.max(maxValue, parsedValue);
  }, 0);

  return `medication-option-${maxNumericId + 1}`;
};

const getMedicationOptions = (data: BlockData): MedicationOption[] => {
  if (Array.isArray(data.options) && data.options.length > 0) {
    return data.options.map((option: any, index: number) => ({
      id: option.id || `medication-option-${index}`,
      label: option.label || option.value || `Medication ${index + 1}`,
      value: option.value || option.label || `medication-${index + 1}`,
    }));
  }

  return (data.labels || []).map((label: string, index: number) => ({
    id: `medication-option-${index}`,
    label,
    value: String((data.values || [])[index] || label),
  }));
};

const getSelectedMedications = (
  value: unknown,
  options: MedicationOption[],
): MedicationOption[] => {
  if (value === undefined || value === null || value === '') {
    return [];
  }

  const rawSelections = Array.isArray(value) ? value : [value];

  return rawSelections
    .map((selection, index) => {
      if (
        selection &&
        typeof selection === 'object' &&
        !Array.isArray(selection)
      ) {
        const selectionRecord = selection as Record<string, unknown>;
        const rawValue = selectionRecord.value;
        const rawLabel = selectionRecord.label;
        const matchedOption =
          rawValue !== undefined
            ? options.find((option) => option.value === String(rawValue))
            : undefined;

        return {
          id: String(
            selectionRecord.id || matchedOption?.id || `selected-${index}`,
          ),
          label: String(
            rawLabel ||
              matchedOption?.label ||
              rawValue ||
              `Medication ${index + 1}`,
          ),
          value: String(
            rawValue ||
              matchedOption?.value ||
              rawLabel ||
              `medication-${index + 1}`,
          ),
        };
      }

      // Older answers saved the option value; newer ones save its label, then the dose and frequency.
      const { name, dose, frequency } = parseMedication(String(selection));
      const matchedOption = options.find(
        (option) => option.value === name || option.label === name,
      );

      return {
        ...(matchedOption || {
          id: `selected-${index}`,
          label: name,
          value: name,
        }),
        dose,
        frequency,
      };
    })
    .filter(Boolean);
};

const MedicationBottleI: React.FC = () => (
  <svg
    className="shrink-0"
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="23"
    viewBox="0 0 18 23"
    fill="none"
  >
    <path
      d="M6 14.3171H12M9 11.2439V17.3902M15.6627 8.62127C16.5257 9.65261 17 10.9662 17 12.3245V19.9512C17 21.0827 16.1046 22 15 22H3C1.89543 22 1 21.0827 1 19.9512V12.3245C1 10.9662 1.47434 9.65261 2.3373 8.62127C3.39263 7.36003 4.93328 6.63415 6.55489 6.63415H11.4451C13.0667 6.63415 14.6074 7.36003 15.6627 8.62127ZM5.5 4.07317H12.5C13.3284 4.07317 14 3.38522 14 2.53659C14 1.68795 13.3284 1 12.5 1H5.5C4.67157 1 4 1.68795 4 2.53659C4 3.38522 4.67157 4.07317 5.5 4.07317Z"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const renderHighlightedText = (text: string, query: string) => {
  if (!query.trim()) return text;

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escapedQuery})`, 'ig'));

  return parts.map((part, index) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <strong key={`${part}-${index}`}>{part}</strong>
    ) : (
      <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>
    ),
  );
};

interface SearchResultRowProps {
  theme: ThemeDefinition;
  disabled?: boolean;
  icon: React.ReactNode;
  onPick: () => void;
  children: React.ReactNode;
}

const SearchResultRow: React.FC<SearchResultRowProps> = ({
  theme,
  disabled = false,
  icon,
  onPick,
  children,
}) => (
  <div className="search-result-item">
    <div
      className={cn(
        theme.field.selectableBox,
        theme.field.selectableBoxDefault,
        theme.field.selectableBoxHover,
        theme.field.selectableBoxFocus,
        'flex items-center gap-4 rounded-3xl px-5 py-4',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      )}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick();
        }
      }}
      style={{ color: theme.colors.text }}
    >
      <span
        className={cn(
          theme.container.activeBg,
          theme.container.activeBorder,
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
        )}
        style={{ color: theme.colors.text }}
      >
        {icon}
      </span>
      <span className={cn(theme.field.selectableBoxText, 'min-w-0 flex-1 truncate')}>
        {children}
      </span>
    </div>
  </div>
);

interface SelectedMedicationListProps {
  selectedOptions: MedicationOption[];
  disabled?: boolean;
  theme: ThemeDefinition;
  onRemoveOption?: (option: MedicationOption) => void;
  askDetails?: boolean;
  onDetailChange?: (option: MedicationOption, field: DetailField, value: string) => void;
}

const SelectedMedicationList: React.FC<SelectedMedicationListProps> = ({
  selectedOptions,
  disabled = false,
  theme,
  onRemoveOption,
  askDetails = false,
  onDetailChange,
}) => {
  if (selectedOptions.length === 0) {
    return null;
  }

  const primaryColor = theme.colors.primary;

  return (
    <section
      aria-label="Your current medications"
      className="space-y-3"
      data-recording-mask
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4
            className={cn(theme.field.label, 'mb-0 text-left')}
            style={{ color: theme.colors.text }}
          >
            Your current medications
          </h4>
        </div>
      </div>

      <ul className="flex flex-col gap-4" aria-live="polite">
        {selectedOptions.map((option, index) => (
          <li
            key={option.id || `${option.value}-${index}`}
            className={cn(
              'mb-0 flex flex-col gap-3 rounded-sm border border-l-[3px] px-3 py-3 shadow-none transition-colors sm:px-4 bg-white',
            )}
            style={{
              borderColor: theme.colors.border,
              borderLeftColor: primaryColor,
            }}
          >
            <div className="flex items-center gap-3">
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: primaryColor,
              }}
            />

            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  theme.field.text,
                  'block text-sm font-semibold leading-5 sm:text-[15px]',
                )}
              >
                {option.label}
              </span>
            </span>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemoveOption?.(option)}
              aria-label={`Remove ${option.label}`}
              className={cn(
                'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm px-0 py-0 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                disabled
                  ? 'cursor-not-allowed opacity-40'
                  : 'cursor-pointer opacity-65 hover:opacity-100',
              )}
              style={{
                color: theme.colors.text,
                outlineColor: primaryColor,
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            </div>
            {askDetails ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex min-w-0 flex-col gap-1">
                  <span className="text-xs font-medium" style={{ color: theme.colors.text }}>
                    Dose
                  </span>
                  <Input
                    value={option.dose ?? ''}
                    disabled={disabled}
                    placeholder="e.g. 500 mg"
                    aria-label={`Dose of ${option.label}`}
                    className="h-11 rounded-lg border bg-white px-3 text-base shadow-none"
                    style={{ borderColor: theme.colors.border, color: theme.colors.text }}
                    onChange={(event) =>
                      onDetailChange?.(option, 'dose', event.target.value.replace(/\s+—\s+/g, ' '))
                    }
                  />
                </label>
                <div className="flex min-w-0 flex-col gap-1 sm:col-span-2" role="radiogroup" aria-label={`How often you take ${option.label}`}>
                  <span className="text-xs font-medium" style={{ color: theme.colors.text }}>
                    How often
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {FREQUENCY_OPTIONS.map((frequency) => {
                      const chosen =
                        frequency === OTHER_FREQUENCY
                          ? isOtherFrequency(option.frequency)
                          : option.frequency === frequency;
                      return (
                        <button
                          key={frequency}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          disabled={disabled}
                          onClick={() =>
                            chosen && frequency === OTHER_FREQUENCY
                              ? undefined
                              : onDetailChange?.(option, 'frequency', frequency)
                          }
                          className="rounded-full border px-3 py-1.5 text-center text-sm transition-colors"
                          style={{
                            borderColor: chosen ? primaryColor : theme.colors.border,
                            backgroundColor: chosen ? primaryColor : 'transparent',
                            color: chosen ? theme.colors.background : theme.colors.text,
                          }}
                        >
                          {frequency}
                        </button>
                      );
                    })}
                  </div>
                  {isOtherFrequency(option.frequency) ? (
                    <Input
                      value={option.frequency === OTHER_FREQUENCY ? '' : option.frequency}
                      disabled={disabled}
                      autoFocus
                      placeholder="e.g. Every other day"
                      aria-label={`How often you take ${option.label}, in your own words`}
                      className="mt-1 h-11 rounded-lg border bg-white px-3 text-base shadow-none"
                      style={{ borderColor: theme.colors.border, color: theme.colors.text }}
                      onChange={(event) =>
                        onDetailChange?.(
                          option,
                          'frequency',
                          event.target.value.replace(/\s+—\s+/g, ' ').replace(/,/g, ' ') ||
                            OTHER_FREQUENCY,
                        )
                      }
                    />
                  ) : null}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
};

const MedicationSearchUi: React.FC<MedicationSearchUiProps> = ({
  label,
  description,
  options,
  selectedOptions,
  disabled = false,
  theme,
  searchLabel = DEFAULT_SEARCH_LABEL,
  optionLimit,
  lookup = null,
  defaultSearchOpen = false,
  onSelectOption,
  onRemoveOption,
  onAddCustomMedication,
  askDetails = false,
  onDetailChange,
}) => {
  const visibleOptions =
    typeof optionLimit === 'number' ? options.slice(0, optionLimit) : options;
  const [isSearchOpen, setIsSearchOpen] = useState(defaultSearchOpen);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const typed = searchValue.trim();
  const query = typed.toLowerCase();
  const drugs = useDrugLookup(searchValue, lookup);
  // Names that start with the query come first; the sort keeps the list order within each group.
  const filteredOptions = visibleOptions
    .filter((option) =>
      `${option.label} ${option.value}`.toLowerCase().includes(query),
    )
    .sort(
      (a, b) =>
        Number(!a.label.toLowerCase().startsWith(query)) -
        Number(!b.label.toLowerCase().startsWith(query)),
    );
  const listMatches = typed
    ? filteredOptions.slice(0, lookup ? MAX_LIST_MATCHES : undefined)
    : visibleOptions;
  // The block's own list answers at once; the full drug list adds what it doesn't already name.
  const knownNames = new Set(
    [...listMatches, ...selectedOptions].flatMap((option) =>
      drugNameKeys(option.label),
    ),
  );
  const lookupMatches: MedicationOption[] = drugs.results
    .filter((name) => !drugNameKeys(name).some((key) => knownNames.has(key)))
    .slice(0, Math.max(0, MAX_RESULTS - listMatches.length))
    .map((name) => ({ id: `lookup-${name.toLowerCase()}`, label: name, value: name }));
  const displayedOptions = [...listMatches, ...lookupMatches];
  // Anything typed can be added as it is, unless a result or a chosen medication already goes by that name
  // ("losartan" matches "Losartan (Cozaar)").
  const goesBy = (option: MedicationOption) =>
    option.label.toLowerCase() === query ||
    drugNameKeys(option.label).includes(query);
  const alreadyChosen = typed.length >= 2 && selectedOptions.some(goesBy);
  const canAddTyped =
    typed.length >= 2 && !alreadyChosen && !displayedOptions.some(goesBy);
  const searching = drugs.loading && displayedOptions.length === 0;
  const handleSelect = (option: MedicationOption) => {
    if (disabled) return;
    onSelectOption?.(option);
    setSearchValue('');
    setIsSearchOpen(false);
  };
  const handleAddTyped = () => {
    if (!canAddTyped || disabled) return;
    onAddCustomMedication?.({
      id: `custom-${query.replace(/\s+/g, '-')}`,
      label: typed,
      value: typed,
    });
    setSearchValue('');
    setIsSearchOpen(false);
  };

  return (
    <div className="survey-medication-search w-full min-w-0 space-y-4">
      {label && <h3 className={cn('text-lg font-bold block', theme.field.label, 'text-left')}>{label}</h3>}

      {description && (
        <p
          className={cn(
            'text-sm text-muted-foreground',
            theme.field.description,
            'text-left',
          )}
        >
          {description}
        </p>
      )}

      <div className="autocomplete">
        <div className="floating-label-input-container relative mb-4 w-full">
          <label
            htmlFor={`${label || 'medication-search'}-autocomplete-input`}
            className={cn(
              'floating-label absolute left-14 transition-all duration-200',
              searchValue || isSearchFocused ? 'text-sm' : 'text-lg',
            )}
            style={{
              color: theme.colors.text,
              // Empty, the label sits on the box's middle line with the icon; typing lifts it above the text.
              top: searchValue || isSearchFocused ? 16 : 40,
              transform:
                searchValue || isSearchFocused ? 'none' : 'translateY(-50%)',
            }}
          >
            {searchLabel}
          </label>
          <input
            id={`${label || 'medication-search'}-autocomplete-input`}
            placeholder=""
            inputMode="text"
            className={cn(
              theme.field.input,
              'h-20 rounded-3xl border bg-white pb-2 pl-14 pr-4 pt-9',
            )}
            data-ignore-input="true"
            type="text"
            value={searchValue}
            disabled={disabled}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => {
              const nextValue = e.target.value;
              setSearchValue(nextValue);
              setIsSearchOpen(nextValue.trim().length > 0);
            }}
            style={{
              borderColor: isSearchOpen
                ? theme.colors.primary
                : theme.colors.border,
              borderRadius: 24,
              boxShadow: 'none',
            }}
          />
          <div
            className="pointer-events-none absolute"
            style={{ left: 20, top: 40, transform: 'translateY(-50%)', display: 'flex' }}
          >
            <Search
              className="h-[22px] w-[22px]"
              style={{ color: theme.colors.text }}
            />
          </div>
          <span className="text-[14px]" style={{ color: theme.colors.error }} />
        </div>

        {isSearchOpen &&
          (displayedOptions.length > 0 ||
            searching ||
            alreadyChosen ||
            canAddTyped) && (
          <div
            data-recording-mask
            className={cn(
              theme.container.card,
              theme.container.border,
              'flex flex-col gap-4 rounded-3xl px-3 py-4 shadow-none',
            )}
          >
            {displayedOptions.map((option, index) => (
              <SearchResultRow
                key={option.id || `${option.value}-${index}`}
                theme={theme}
                disabled={disabled}
                icon={<MedicationBottleI />}
                onPick={() => handleSelect(option)}
              >
                {renderHighlightedText(option.label, searchValue)}
              </SearchResultRow>
            ))}
            {(searching || alreadyChosen) && (
              <p
                className={cn(theme.field.text, 'px-4 text-left text-sm')}
                style={{ color: theme.colors.text }}
              >
                {alreadyChosen ? 'Already in your list' : 'Searching…'}
              </p>
            )}
            {canAddTyped && (
              <SearchResultRow
                theme={theme}
                disabled={disabled}
                icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                onPick={handleAddTyped}
              >
                Add <strong>&ldquo;{typed}&rdquo;</strong>
              </SearchResultRow>
            )}
          </div>
        )}
      </div>

      <SelectedMedicationList
        selectedOptions={selectedOptions}
        disabled={disabled}
        theme={theme}
        onRemoveOption={onRemoveOption}
        askDetails={askDetails}
        onDetailChange={onDetailChange}
      />
    </div>
  );
};

const MedicationSearchBlockForm: React.FC<ContentBlockItemProps> = ({
  data,
  onUpdate,
}) => {
  const [newMedicationLabel, setNewMedicationLabel] = useState('');
  const [newMedicationValue, setNewMedicationValue] = useState('');
  const options = getMedicationOptions(data);

  const handleChange = (field: string, value: unknown) => {
    onUpdate?.({
      ...data,
      [field]: value,
    });
  };

  const handleAddOption = () => {
    if (!newMedicationLabel.trim()) return;

    handleChange('options', [
      ...options,
      {
        id: getNextMedicationOptionId(options),
        label: newMedicationLabel.trim(),
        value: newMedicationValue.trim() || newMedicationLabel.trim(),
      },
    ]);

    setNewMedicationLabel('');
    setNewMedicationValue('');
  };

  const handleUpdateOption = (
    index: number,
    field: 'label' | 'value',
    value: string,
  ) => {
    const nextOptions = [...options];
    nextOptions[index] = {
      ...nextOptions[index],
      [field]: value,
    };

    handleChange('options', nextOptions);
  };

  const handleRemoveOption = (index: number) => {
    const nextOptions = [...options];
    nextOptions.splice(index, 1);
    handleChange('options', nextOptions);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-sm" htmlFor="fieldName">
            Field Name
          </Label>
          <Input
            id="fieldName"
            value={data.fieldName || ''}
            onChange={(e) => handleChange('fieldName', e.target.value)}
            placeholder="medications"
          />
          <p className="text-xs text-muted-foreground">
            Unique identifier for storing responses
          </p>
        </div>

        <div className="space-y-2">
          <Label className="text-sm" htmlFor="label">
            Question Label
          </Label>
          <Input
            id="label"
            value={data.label || ''}
            onChange={(e) => handleChange('label', e.target.value)}
            placeholder="Please list medications you are currently taking."
          />
          <p className="text-xs text-muted-foreground">
            Prompt shown above the medication search UI
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm" htmlFor="description">
          Description (optional)
        </Label>
        <Textarea
          id="description"
          value={data.description || ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Shown below the question"
          rows={2}
        />
      </div>

      <div className="flex items-start gap-2">
        <input
          id="drugLookup"
          type="checkbox"
          className="mt-1"
          checked={data.drugLookup !== false}
          onChange={(e) => handleChange('drugLookup', e.target.checked)}
        />
        <div className="space-y-1">
          <Label className="text-sm" htmlFor="drugLookup">
            Search the full US drug list
          </Label>
          <p className="text-xs text-muted-foreground">
            Adds matches from the National Library of Medicine (RxTerms) to the
            options below. Only the typed text is sent.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2">
        <input
          id="catalogLookup"
          type="checkbox"
          className="mt-1"
          checked={data.catalogLookup !== false}
          onChange={(e) => handleChange('catalogLookup', e.target.checked)}
        />
        <div className="space-y-1">
          <Label className="text-sm" htmlFor="catalogLookup">
            Search the clinic&apos;s EMR drug catalog
          </Label>
          <p className="text-xs text-muted-foreground">
            Adds the clinic&apos;s own medications from UniEMR. Works on enrollment links.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2">
        <input
          id="savePatientRecord"
          type="checkbox"
          className="mt-1"
          checked={data.savePatientRecord !== false}
          onChange={(e) => handleChange('savePatientRecord', e.target.checked)}
        />
        <div className="space-y-1">
          <Label className="text-sm" htmlFor="savePatientRecord">
            Save to the patient&apos;s EMR record
          </Label>
          <p className="text-xs text-muted-foreground">
            Also writes the chosen medications to the patient&apos;s medication list in UniEMR.
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-md border p-4">
        <div className="flex items-center justify-between">
          <Label className="text-sm">Medication Options</Label>
          <span className="text-xs text-muted-foreground">
            Configure the label and submitted value for each medication
          </span>
        </div>

        <div className="space-y-3">
          {options.map((option, index) => (
            <div
              key={option.id || `medication-option-${index}`}
              className="flex items-center gap-2"
            >
              <div className="w-6 text-xs text-muted-foreground">
                {index + 1}
              </div>
              <div className="grow grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Label</Label>
                  <Input
                    value={option.label}
                    onChange={(e) =>
                      handleUpdateOption(index, 'label', e.target.value)
                    }
                    placeholder="Medication label"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Value</Label>
                  <Input
                    value={option.value}
                    onChange={(e) =>
                      handleUpdateOption(index, 'value', e.target.value)
                    }
                    placeholder="Medication value"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleRemoveOption(index)}
                className="text-destructive"
              >
                <CircleX className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="border-t pt-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 flex items-center justify-center">
              <CirclePlus className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="grow grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Label</Label>
                <Input
                  value={newMedicationLabel}
                  onChange={(e) => setNewMedicationLabel(e.target.value)}
                  placeholder="New medication label"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddOption()}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Value</Label>
                <Input
                  value={newMedicationValue}
                  onChange={(e) => setNewMedicationValue(e.target.value)}
                  placeholder="New medication value"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddOption()}
                />
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleAddOption}
            >
              <CirclePlus className="h-4 w-4 text-primary" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

const MedicationSearchBlockItem: React.FC<ContentBlockItemProps> = ({
  data,
}) => {
  const options = getMedicationOptions(data);

  return (
    <Card className="space-y-3 p-4">
      <MedicationSearchUi
        label={data.label}
        description={data.description}
        options={options}
        selectedOptions={options.slice(0, 1)}
        theme={themes.default}
        optionLimit={Math.min(options.length, 2) || 1}
      />
    </Card>
  );
};

const MedicationSearchBlockPreview: React.FC = () => {
  const options: MedicationOption[] = [
    {
      id: 'preview-losartan',
      label: 'Losartan',
      value: 'Cozaar',
    },
  ];

  return (
    <div className="w-full py-1">
      <MedicationSearchUi
        options={options}
        selectedOptions={options}
        theme={themes.default}
        optionLimit={1}
      />
    </div>
  );
};

const MedicationSearchRenderer = forwardRef<HTMLDivElement, BlockRendererProps>(
  ({ block, value, onChange, error, disabled, theme: themeProp }, ref) => {
    const theme = themeProp ?? themes.default;
    const { customData } = useSurveyForm();
    const enrollment = customData?.emrEnrollmentUtils ?? customData?.enrollmentModule;
    const options = getMedicationOptions(block);
    const selectedOptions = getSelectedMedications(value, options);
    const lookup = React.useMemo(
      () =>
        combineLookups([
          block.catalogLookup !== false ? catalogSearch(enrollment) : null,
          block.drugLookup !== false ? searchRxTerms : null,
        ]),
      [block.catalogLookup, block.drugLookup, enrollment],
    );

    // The answer goes into the intake as usual and, on enrollment links, onto the patient's EMR record.
    const save = (names: string[]) => {
      onChange?.(names);
      if (block.savePatientRecord === false) return;
      try {
        enrollment?.updatePatientField?.(
          'medications',
          names,
          enrollment.getPatientAuthStorageKey?.(),
        );
      } catch {
        // The intake answer is saved either way.
      }
    };

    // Answers store the medication name the patient saw, not the option value.
    const handleSelectOption = (option: MedicationOption) => {
      if (disabled) return;

      const alreadySelected = selectedOptions.some(
        (selectedOption) =>
          selectedOption.value === option.value ||
          selectedOption.label === option.label,
      );

      if (alreadySelected) return;

      save([...selectedOptions.map(formatMedication), option.label]);
    };

    const handleRemoveOption = (option: MedicationOption) => {
      if (disabled) return;

      save(
        selectedOptions
          .filter((selectedOption) => selectedOption.value !== option.value)
          .map(formatMedication),
      );
    };

    const handleDetailChange = (
      option: MedicationOption,
      field: DetailField,
      detail: string,
    ) => {
      if (disabled) return;
      save(
        selectedOptions.map((selectedOption) =>
          formatMedication(
            selectedOption.value === option.value
              ? { ...selectedOption, [field]: detail }
              : selectedOption,
          ),
        ),
      );
    };

    return (
      <div ref={ref}>
        <MedicationSearchUi
          label={block.label}
          description={block.description}
          options={options}
          selectedOptions={selectedOptions}
          error={error}
          disabled={disabled}
          theme={theme}
          lookup={lookup}
          onSelectOption={handleSelectOption}
          onRemoveOption={handleRemoveOption}
          onAddCustomMedication={handleSelectOption}
          askDetails={block.askDetails !== false}
          onDetailChange={handleDetailChange}
        />
      </div>
    );
  },
);

MedicationSearchRenderer.displayName = 'MedicationSearchRenderer';

export const MedicationDoseSearchBlock: BlockDefinition = {
  type: 'medicationDoseSearch',
  name: 'Medication Search with Dose',
  description:
    'Medication search that also asks the dose and how often for each chosen medication',
  icon: <Search className="w-4 h-4" />,
  defaultData: {
    type: 'medicationDoseSearch',
    fieldName: DEFAULT_FIELD_NAME,
    label: 'Please list medications you are currently taking.',
    options: createDefaultMedicationOptions(),
    defaultValue: [],
  },
  generateDefaultData: () => ({
    type: 'medicationDoseSearch',
    fieldName: DEFAULT_FIELD_NAME,
    label: 'Please list medications you are currently taking.',
    options: createDefaultMedicationOptions(),
    defaultValue: [],
  }),
  renderItem: (props) => <MedicationSearchBlockItem {...props} />,
  renderFormFields: (props) => <MedicationSearchBlockForm {...props} />,
  renderPreview: () => <MedicationSearchBlockPreview />,
  renderBlock: (props) => <MedicationSearchRenderer {...props} />,
  validate: (data) => {
    if (!data.fieldName) return 'Field name is required';
    if (!data.label) return 'Label is required';

    const options = getMedicationOptions(data);
    if (options.length === 0)
      return 'At least one medication option is required';
    if (options.some((option) => !option.label || !option.value)) {
      return 'Each medication must have both a label and value';
    }

    return null;
  },
  validateValue: (value, data) => {
    if (data.required && (!Array.isArray(value) || value.length === 0)) {
      /* This won't be visible but won't let user pass (Continue button will be disabled). */
      return 'Error.';
    }

    if (
      data.askDetails !== false &&
      Array.isArray(value) &&
      value.some((item) => {
        const { dose, frequency } = parseMedication(String(item));
        return !dose || !hasFrequency(frequency);
      })
    ) {
      return 'Please add the dose and how often for each medication.';
    }

    return null;
  },
  outputSchema: {
    type: 'array',
    items: {
      type: 'string',
    },
  },
};