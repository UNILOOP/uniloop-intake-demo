import React, { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react';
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
import { Card } from '@/packages/survey-form-package/src/components/ui/card';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';
import { CheckSquare, Plus, Search, ShieldAlert, X } from 'lucide-react';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import { themes } from '@/packages/survey-form-package/src/themes';

// No moves on; Yes opens a search over the UniEMR allergen catalog, with a short list in patient words
// first and the typed text always available as its own entry.

interface Allergen {
  id: string;
  label: string;
}

interface AllergyAnswer {
  choice: 'no' | 'yes' | null;
  allergies: string[];
}

const DEFAULTS = {
  fieldName: 'allergies',
  label: 'Do you have any allergies?',
  description: 'Include medications, foods and anything else you react to.',
  noLabel: 'No',
  yesLabel: 'Yes',
  searchPrompt: 'Search for your allergies and add each one.',
  searchLabel: 'Search allergies',
  buttonText: 'Next',
};

const SEPARATOR = '; ';
const LOOKUP_DELAY_MS = 250;
const LOOKUP_TIMEOUT_MS = 4000;
const MAX_LIST_MATCHES = 5;
const MAX_RESULTS = 8;
const ADVANCE_DELAY_MS = 150;
const LEAVE_TIMEOUT_MS = 1000;
const OPEN_TRANSITION = 'grid-template-rows 0.5s ease, opacity 0.5s ease';
const CLOSE_TRANSITION = 'grid-template-rows 0.3s ease, opacity 0.3s ease';

// Common allergies in the words patients use. The catalog has the clinical names; these catch "hay fever",
// "sulfa" or "Advil", which the catalog doesn't know.
const DEFAULT_ALLERGENS = [
  'Penicillins (amoxicillin, Augmentin)',
  'Sulfa drugs (Bactrim, sulfamethoxazole)',
  'NSAIDs (ibuprofen, Advil, naproxen, Aleve)',
  'Aspirin',
  'Cephalosporins (cephalexin, Keflex)',
  'Codeine',
  'Morphine',
  'Opioids (hydrocodone, oxycodone)',
  'Tetracyclines (doxycycline)',
  'Macrolides (azithromycin, Z-Pak, erythromycin)',
  'Fluoroquinolones (ciprofloxacin, levofloxacin)',
  'Semaglutide (Ozempic, Wegovy, Rybelsus)',
  'Tirzepatide (Mounjaro, Zepbound)',
  'Iodine or contrast dye',
  'Local anesthetics (lidocaine, Novocain)',
  'Peanuts',
  'Tree nuts (almond, cashew, walnut)',
  'Shellfish (shrimp, crab, lobster)',
  'Fish',
  'Milk or dairy',
  'Eggs',
  'Wheat or gluten',
  'Soy',
  'Sesame',
  'Hay fever or seasonal allergies (pollen)',
  'Dust mites',
  'Mold',
  'Cat dander',
  'Dog dander',
  'Bee or wasp stings',
  'Latex',
  'Adhesive tape or bandages',
  'Nickel',
];

const getNoLabel = (data: BlockData) => data.noLabel || DEFAULTS.noLabel;
const getYesLabel = (data: BlockData) => data.yesLabel || DEFAULTS.yesLabel;

const getQuickList = (data: BlockData): Allergen[] => {
  const labels: string[] = Array.isArray(data.allergens) ? data.allergens : DEFAULT_ALLERGENS;
  return labels
    .map((label) => String(label ?? '').trim())
    .filter(Boolean)
    .map((label, index) => ({ id: `allergen-${index + 1}`, label }));
};

// Saved as text, like the Yes/No block, because the patient intake shows text answers as they are:
// "No", or "Yes: Penicillins (amoxicillin, Augmentin); Peanuts".
const formatAnswer = (answer: AllergyAnswer, data: BlockData): string => {
  if (answer.choice === 'no') return getNoLabel(data);
  if (answer.choice !== 'yes') return '';
  return answer.allergies.length
    ? `${getYesLabel(data)}: ${answer.allergies.join(SEPARATOR)}`
    : getYesLabel(data);
};

const parseAnswer = (value: unknown, data: BlockData): AllergyAnswer => {
  if (Array.isArray(value)) {
    const allergies = value.map(String).filter(Boolean);
    return { choice: allergies.length ? 'yes' : null, allergies };
  }
  if (typeof value !== 'string') return { choice: null, allergies: [] };
  const yesLabel = getYesLabel(data);
  if (value === getNoLabel(data)) return { choice: 'no', allergies: [] };
  if (value === yesLabel) return { choice: 'yes', allergies: [] };
  if (value.startsWith(`${yesLabel}: `)) {
    return {
      choice: 'yes',
      allergies: value
        .slice(yesLabel.length + 2)
        .split(SEPARATOR)
        .map((item) => item.trim())
        .filter(Boolean),
    };
  }
  return { choice: null, allergies: [] };
};

const isAnswerComplete = (answer: AllergyAnswer) =>
  answer.choice === 'no' || (answer.choice === 'yes' && answer.allergies.length > 0);

// Catalog names read "Peanut (substance)" or "penicillin G"; show "Peanut" and "Penicillin G".
const tidyCatalogName = (name: string): string => {
  const trimmed = name.replace(/\s*\(substance\)\s*$/i, '').trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};

// The names an allergy goes by: "Penicillins (amoxicillin, Augmentin)" gives penicillins, amoxicillin
// and augmentin, so "amoxicillin" from the catalog isn't listed twice. A plural counts as its singular
// ("Peanuts" and "Peanut").
const nameKeys = (label: string): string[] => {
  const match = label.toLowerCase().match(/^([^(]+?)\s*(?:\((.*)\))?$/);
  const keys = match ? [match[1], ...(match[2] || '').split(',')] : [label.toLowerCase()];
  return keys
    .map((key) => key.trim())
    .filter(Boolean)
    .map((key) => (key.length > 3 && key.endsWith('s') && !key.endsWith('ss') ? key.slice(0, -1) : key));
};

type CatalogSearch = (term: string, signal: AbortSignal) => Promise<string[]>;

const catalogSearch = (enrollment: any): CatalogSearch | null =>
  typeof enrollment?.searchAllergens === 'function'
    ? async (term, signal) => {
        try {
          const response = await enrollment.searchAllergens(term, { signal });
          const entries = Array.isArray(response?.data) ? response.data : [];
          return entries
            .map((entry: any) => tidyCatalogName(String(entry?.attributes?.name ?? entry?.name ?? '')))
            .filter(Boolean);
        } catch {
          return [];
        }
      }
    : null;

// Searches the catalog after a short pause in typing. [] while waiting or when it fails.
const useCatalogLookup = (query: string, search: CatalogSearch | null) => {
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = query.trim();
    setResults([]);
    if (!search || term.length < 2) {
      setLoading(false);
      return;
    }
    setLoading(true);
    let cancelled = false;
    const controller = new AbortController();
    const delayId = window.setTimeout(async () => {
      const timeoutId = window.setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
      const names = await search(term, controller.signal).catch(() => []);
      window.clearTimeout(timeoutId);
      if (cancelled) return;
      setResults(names);
      setLoading(false);
    }, LOOKUP_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(delayId);
      controller.abort();
    };
  }, [query, search]);

  return { results, loading };
};

const renderHighlightedText = (text: string, query: string) => {
  if (!query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.split(new RegExp(`(${escaped})`, 'ig')).map((part, index) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <strong key={`${part}-${index}`}>{part}</strong>
    ) : (
      <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>
    ),
  );
};

// Same markup and theme classes as the Yes/No block and the platform's Selectable Box Question.
const AnswerBox: React.FC<{
  label: string;
  selected: boolean;
  disabled?: boolean;
  theme: ThemeDefinition;
  onSelect?: () => void;
}> = ({ label, selected, disabled, theme, onSelect }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    disabled={disabled}
    onClick={onSelect}
    className={cn(
      'block w-full cursor-pointer text-left',
      theme.field.selectableBox || 'p-5 transition-all duration-200 cursor-pointer rounded-lg',
      selected
        ? theme.field.selectableBoxSelected || 'border border-gray-400 bg-gray-50'
        : theme.field.selectableBoxDefault || 'border border-gray-300 bg-white hover:bg-gray-50',
      !disabled && (theme.field.selectableBoxHover || 'hover:border-gray-400'),
      theme.field.selectableBoxFocus ||
        'focus-within:ring-2 focus-within:ring-gray-500 focus-within:ring-offset-2',
      disabled && (theme.field.selectableBoxDisabled || 'opacity-50 cursor-not-allowed'),
    )}
  >
    <div className="flex items-center justify-between">
      <span
        className={cn(
          theme.field.selectableBoxText || 'text-gray-900 text-base font-normal',
          selected && (theme.field.selectableBoxTextSelected || 'text-gray-900 font-normal'),
        )}
      >
        {label}
      </span>
      {selected && (
        <div
          className={cn(
            'flex h-5 w-5 items-center justify-center rounded-full',
            theme.field.selectableBoxIndicator || 'bg-gray-600 text-white',
          )}
        >
          <CheckSquare className={cn('h-3 w-3', theme.field.selectableBoxIndicatorIcon || 'text-white')} />
        </div>
      )}
    </div>
  </button>
);

const ResultRow: React.FC<{
  theme: ThemeDefinition;
  disabled?: boolean;
  icon: React.ReactNode;
  onPick: () => void;
  children: React.ReactNode;
}> = ({ theme, disabled, icon, onPick, children }) => (
  <div
    className={cn(
      theme.field.selectableBox,
      theme.field.selectableBoxDefault,
      theme.field.selectableBoxHover,
      theme.field.selectableBoxFocus,
      'flex items-center gap-4 rounded-[14px] p-4',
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
    <span className={cn(theme.field.selectableBoxText, 'min-w-0 flex-1 truncate')}>{children}</span>
  </div>
);

interface AllergySearchUiProps {
  data: BlockData;
  answer: AllergyAnswer;
  theme: ThemeDefinition;
  disabled?: boolean;
  search?: CatalogSearch | null;
  inputRef?: React.Ref<HTMLInputElement>;
  onChoose?: (choice: 'no' | 'yes') => void;
  onAdd?: (label: string) => void;
  onRemove?: (label: string) => void;
  onContinue?: () => void;
}

const AllergySearchUi: React.FC<AllergySearchUiProps> = ({
  data,
  answer,
  theme,
  disabled,
  search = null,
  inputRef,
  onChoose,
  onAdd,
  onRemove,
  onContinue,
}) => {
  const idPrefix = useId();
  const questionId = `${idPrefix}-question`;
  const inputId = `${idPrefix}-search`;
  const open = answer.choice === 'yes';
  const [searchValue, setSearchValue] = useState('');
  const [focused, setFocused] = useState(false);
  const typed = searchValue.trim();
  const query = typed.toLowerCase();
  const catalog = useCatalogLookup(searchValue, search);

  const chosenKeys = new Set(answer.allergies.flatMap(nameKeys));
  const isChosen = (label: string) => nameKeys(label).some((key) => chosenKeys.has(key));
  const listMatches = typed
    ? getQuickList(data)
        .filter((item) => item.label.toLowerCase().includes(query) && !isChosen(item.label))
        .sort(
          (a, b) =>
            Number(!a.label.toLowerCase().startsWith(query)) -
            Number(!b.label.toLowerCase().startsWith(query)),
        )
        .slice(0, MAX_LIST_MATCHES)
    : [];
  const knownKeys = new Set([...listMatches.map((item) => item.label), ...answer.allergies].flatMap(nameKeys));
  const catalogMatches: Allergen[] = catalog.results
    .filter((name) => !nameKeys(name).some((key) => knownKeys.has(key)))
    .filter((name, index, all) => all.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === index)
    .slice(0, Math.max(0, MAX_RESULTS - listMatches.length))
    .map((label) => ({ id: `catalog-${label.toLowerCase()}`, label }));
  const results = [...listMatches, ...catalogMatches];
  const typedKey = nameKeys(typed)[0] ?? query;
  const goesBy = (label: string) => label.toLowerCase() === query || nameKeys(label).includes(typedKey);
  const alreadyChosen = typed.length >= 2 && answer.allergies.some(goesBy);
  const canAddTyped = typed.length >= 2 && !alreadyChosen && !results.some((item) => goesBy(item.label));
  const searching = catalog.loading && results.length === 0;
  const showResults = typed.length > 0 && (results.length > 0 || searching || alreadyChosen || canAddTyped);

  const pick = (label: string) => {
    if (disabled) return;
    onAdd?.(label);
    setSearchValue('');
  };

  return (
    <div className="survey-allergy-search w-full min-w-0 space-y-4 text-left">
      {data.label && (
        <Label id={questionId} className={cn('block text-lg font-bold', theme.field.label, 'text-left')}>
          {data.label}
        </Label>
      )}
      {data.description && (
        <div className={cn('text-sm text-muted-foreground', theme.field.description, 'text-left')}>
          {data.description}
        </div>
      )}

      <div
        role="radiogroup"
        aria-labelledby={data.label ? questionId : undefined}
        className={cn('my-8 space-y-4', theme.field.selectableBoxContainer || 'space-y-3')}
      >
        <AnswerBox
          label={getNoLabel(data)}
          selected={answer.choice === 'no'}
          disabled={disabled}
          theme={theme}
          onSelect={onChoose ? () => onChoose('no') : undefined}
        />
        <AnswerBox
          label={getYesLabel(data)}
          selected={open}
          disabled={disabled}
          theme={theme}
          onSelect={onChoose ? () => onChoose('yes') : undefined}
        />
      </div>

      {/* The search grows from zero height when Yes is picked. */}
      <div
        aria-hidden={!open}
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          opacity: open ? 1 : 0,
          transition: open ? OPEN_TRANSITION : CLOSE_TRANSITION,
        }}
      >
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          <div className="space-y-4 pb-1">
            {data.searchPrompt && (
              <Label htmlFor={inputId} className={cn('block', theme.field.label, 'text-left')}>
                {data.searchPrompt}
              </Label>
            )}

            <div className="relative w-full">
              <label
                htmlFor={inputId}
                className={cn(
                  'absolute left-14 transition-all duration-200',
                  searchValue || focused ? 'top-6 -translate-y-2 text-sm' : 'top-7 text-lg',
                )}
                style={{ color: theme.colors.text }}
              >
                {data.searchLabel || DEFAULTS.searchLabel}
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                inputMode="text"
                autoComplete="off"
                data-ignore-input="true"
                value={searchValue}
                disabled={disabled || !open}
                tabIndex={open ? undefined : -1}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => setSearchValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (results[0]) pick(results[0].label);
                    else if (canAddTyped) pick(typed);
                  }
                }}
                className={cn(theme.field.input, 'h-20 rounded-[14px] border bg-white pb-2 pl-14 pr-4 pt-9')}
                style={{ borderColor: showResults ? theme.colors.primary : theme.colors.border, boxShadow: 'none' }}
              />
              <div className="absolute left-4 top-10 -translate-y-1/2">
                <Search className="h-[22px] w-[22px]" style={{ color: theme.colors.text }} />
              </div>
            </div>

            {showResults && (
              <div
                data-recording-mask
                className={cn(
                  theme.container.card,
                  theme.container.border,
                  'flex flex-col gap-4 rounded-[14px] px-3 py-4 shadow-none',
                )}
              >
                {results.map((item) => (
                  <ResultRow
                    key={item.id}
                    theme={theme}
                    disabled={disabled}
                    icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
                    onPick={() => pick(item.label)}
                  >
                    {renderHighlightedText(item.label, searchValue)}
                  </ResultRow>
                ))}
                {(searching || alreadyChosen) && (
                  <p className={cn(theme.field.text, 'px-4 text-left text-sm')} style={{ color: theme.colors.text }}>
                    {alreadyChosen ? 'Already in your list' : 'Searching…'}
                  </p>
                )}
                {canAddTyped && (
                  <ResultRow
                    theme={theme}
                    disabled={disabled}
                    icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                    onPick={() => pick(typed)}
                  >
                    Add <strong>&ldquo;{typed}&rdquo;</strong>
                  </ResultRow>
                )}
              </div>
            )}

            {answer.allergies.length > 0 && (
              <section aria-label="Your allergies" className="space-y-3" data-recording-mask>
                <h4 className={cn(theme.field.label, 'mb-0 text-left')} style={{ color: theme.colors.text }}>
                  Your allergies
                </h4>
                <ul className="flex flex-col gap-4" aria-live="polite">
                  {answer.allergies.map((label) => (
                    <li
                      key={label}
                      className="mb-0 flex items-center gap-3 rounded-sm border border-l-[3px] bg-white px-3 py-3 sm:px-4"
                      style={{ borderColor: theme.colors.border, borderLeftColor: theme.colors.primary }}
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: theme.colors.primary }} />
                      <span className={cn(theme.field.text, 'min-w-0 flex-1 text-sm font-semibold leading-5 sm:text-[15px]')}>
                        {label}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onRemove?.(label)}
                        aria-label={`Remove ${label}`}
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm',
                          disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer opacity-65 hover:opacity-100',
                        )}
                        style={{ color: theme.colors.text }}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {data.showContinueButton === false && (
              <button
                type="button"
                disabled={disabled || !open || !isAnswerComplete(answer)}
                tabIndex={open ? undefined : -1}
                onClick={onContinue}
                className={cn(
                  'w-full',
                  theme.button.primary,
                  (disabled || !isAnswerComplete(answer)) && 'cursor-not-allowed opacity-60',
                )}
              >
                {data.buttonText || DEFAULTS.buttonText}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AllergySearchBlockForm: React.FC<ContentBlockItemProps> = ({ data, onUpdate }) => {
  const handleChange = (field: string, value: unknown) => onUpdate?.({ ...data, [field]: value });
  const textField = (field: string, label: string, placeholder: string, help?: string) => (
    <div className="space-y-2">
      <Label className="text-sm" htmlFor={field}>
        {label}
      </Label>
      <Input
        id={field}
        value={data[field] || ''}
        onChange={(e) => handleChange(field, e.target.value)}
        placeholder={placeholder}
      />
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
  const quickList: string[] = Array.isArray(data.allergens) ? data.allergens : DEFAULT_ALLERGENS;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        {textField('fieldName', 'Field Name', DEFAULTS.fieldName, 'Unique identifier for storing responses')}
        {textField('label', 'Question Label', DEFAULTS.label)}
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
      <div className="grid grid-cols-2 gap-4">
        {textField('noLabel', 'No answer', DEFAULTS.noLabel)}
        {textField('yesLabel', 'Yes answer', DEFAULTS.yesLabel)}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {textField('searchPrompt', 'Prompt above the search', DEFAULTS.searchPrompt)}
        {textField('searchLabel', 'Search box label', DEFAULTS.searchLabel)}
      </div>
      {textField('buttonText', 'Button text', DEFAULTS.buttonText)}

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
            Search the UniEMR allergy catalog
          </Label>
          <p className="text-xs text-muted-foreground">
            Adds matches from about 800 drug, food and environmental allergens. Works on enrollment links.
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
            Also writes the chosen allergies to the patient&apos;s allergy list in UniEMR. No sends an empty list, which UniEMR marks as no known allergies (NKA).
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-sm" htmlFor="allergens">
          Quick list (one per line)
        </Label>
        <Textarea
          id="allergens"
          value={quickList.join('\n')}
          onChange={(e) => handleChange('allergens', e.target.value.split('\n'))}
          rows={8}
        />
        <p className="text-xs text-muted-foreground">
          Shown before the catalog matches. Put other names in brackets so they are found too, for example
          &ldquo;Penicillins (amoxicillin, Augmentin)&rdquo;.
        </p>
      </div>
    </div>
  );
};

const AllergySearchBlockItem: React.FC<ContentBlockItemProps> = ({ data }) => (
  <Card className="space-y-3 p-4">
    <AllergySearchUi
      data={{ ...data, showContinueButton: false }}
      answer={{ choice: 'yes', allergies: ['Peanuts'] }}
      theme={themes.default}
      disabled
    />
  </Card>
);

const AllergySearchBlockPreview: React.FC = () => (
  <div className="w-full space-y-2 py-1">
    <AnswerBox label={DEFAULTS.noLabel} selected={false} theme={themes.default} />
    <AnswerBox label={DEFAULTS.yesLabel} selected theme={themes.default} />
  </div>
);

const AllergySearchRenderer = forwardRef<HTMLDivElement, BlockRendererProps>(
  ({ block, value, onChange, disabled, theme: themeProp }, ref) => {
    const theme = themeProp ?? themes.default;
    const { goToNextBlock, customData } = useSurveyForm();
    const enrollment = customData?.emrEnrollmentUtils ?? customData?.enrollmentModule;
    const search = useMemo(
      () => (block.catalogLookup !== false ? catalogSearch(enrollment) : null),
      [block.catalogLookup, enrollment],
    );
    const [answer, setAnswer] = useState<AllergyAnswer>(() => parseAnswer(value ?? block.defaultValue, block));
    const lastSaved = useRef(formatAnswer(answer, block));
    const inputRef = useRef<HTMLInputElement>(null);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
    // Set once the block moves on, so a second click during the exit animation can't skip the next step.
    const leaving = useRef(false);

    useEffect(() => {
      if (typeof value === 'string' && value !== lastSaved.current) {
        lastSaved.current = value;
        setAnswer(parseAnswer(value, block));
      }
    }, [value, block]);

    useEffect(() => {
      const pending = timers.current;
      return () => pending.forEach(clearTimeout);
    }, []);

    // The answer goes into the intake as text and, on enrollment links, onto the patient's EMR record.
    const save = (next: AllergyAnswer) => {
      setAnswer(next);
      const saved = formatAnswer(next, block);
      lastSaved.current = saved;
      onChange?.(saved);
      // A Yes writes the chosen allergies. A No sends an empty list, which UniEMR records as no known
      // allergies (NKA). A Yes with nothing picked yet writes nothing.
      const record = next.choice === 'no' ? [] : next.choice === 'yes' && next.allergies.length > 0 ? next.allergies : null;
      if (block.savePatientRecord !== false && record) {
        try {
          enrollment?.updatePatientField?.('allergies', record, enrollment.getPatientAuthStorageKey?.());
        } catch {
          // The intake answer is saved either way.
        }
      }
      return saved;
    };

    const leave = (saved: string, delay: number) => {
      const fieldName = block.fieldName;
      if (!fieldName) return;
      leaving.current = true;
      timers.current.push(
        setTimeout(() => goToNextBlock({ [fieldName]: saved }), delay),
        setTimeout(() => {
          leaving.current = false;
        }, delay + LEAVE_TIMEOUT_MS),
      );
    };

    const handleChoose = (choice: 'no' | 'yes') => {
      if (disabled || leaving.current) return;
      if (choice === 'no') {
        leave(save({ choice: 'no', allergies: answer.allergies }), ADVANCE_DELAY_MS);
        return;
      }
      if (answer.choice !== 'yes') save({ choice: 'yes', allergies: answer.allergies });
      timers.current.push(setTimeout(() => inputRef.current?.focus(), ADVANCE_DELAY_MS));
    };

    const handleAdd = (label: string) => {
      if (disabled || leaving.current) return;
      const keys = new Set(nameKeys(label));
      if (answer.allergies.some((item) => nameKeys(item).some((key) => keys.has(key)))) return;
      save({ choice: 'yes', allergies: [...answer.allergies, label] });
    };

    const handleRemove = (label: string) => {
      if (disabled || leaving.current) return;
      save({ choice: 'yes', allergies: answer.allergies.filter((item) => item !== label) });
    };

    const handleContinue = () => {
      if (disabled || leaving.current || !isAnswerComplete(answer)) return;
      leave(formatAnswer(answer, block), 0);
    };

    return (
      <div ref={ref}>
        <AllergySearchUi
          data={block}
          answer={answer}
          theme={theme}
          disabled={disabled}
          search={search}
          inputRef={inputRef}
          onChoose={handleChoose}
          onAdd={handleAdd}
          onRemove={handleRemove}
          onContinue={handleContinue}
        />
      </div>
    );
  },
);

AllergySearchRenderer.displayName = 'AllergySearchRenderer';

const createDefaultData = (): BlockData => ({
  type: 'allergySearchBlock',
  fieldName: DEFAULTS.fieldName,
  label: DEFAULTS.label,
  description: DEFAULTS.description,
  noLabel: DEFAULTS.noLabel,
  yesLabel: DEFAULTS.yesLabel,
  searchPrompt: DEFAULTS.searchPrompt,
  searchLabel: DEFAULTS.searchLabel,
  buttonText: DEFAULTS.buttonText,
  allergens: [...DEFAULT_ALLERGENS],
  // The block moves on by itself after No, and draws its own button after Yes.
  showContinueButton: false,
  defaultValue: '',
});

export const AllergySearchBlock: BlockDefinition = {
  type: 'allergySearchBlock',
  name: 'Allergy Search',
  description: 'No moves on; Yes opens an allergy search with the UniEMR catalog',
  icon: <ShieldAlert className="w-4 h-4" />,
  defaultData: createDefaultData(),
  generateDefaultData: createDefaultData,
  renderItem: (props) => <AllergySearchBlockItem {...props} />,
  renderFormFields: (props) => <AllergySearchBlockForm {...props} />,
  renderPreview: () => <AllergySearchBlockPreview />,
  renderBlock: (props) => <AllergySearchRenderer {...props} />,
  validate: (data) => {
    if (!data.fieldName) return 'Field name is required';
    if (!data.label) return 'Label is required';
    if (getNoLabel(data) === getYesLabel(data)) return 'The two answers must be different';
    return null;
  },
  // Not shown: the disabled button already tells the patient to add an allergy after Yes.
  validateValue: (value, data) => (isAnswerComplete(parseAnswer(value, data)) ? null : 'Error.'),
  // "No", or "Yes: <allergy>; <allergy>", using the builder's answer labels.
  outputSchema: {
    type: 'string',
  },
};