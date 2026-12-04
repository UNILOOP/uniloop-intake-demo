import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import type {
  BlockData,
  BlockDefinition,
  BlockRendererProps,
  ContentBlockItemProps,
  ThemeDefinition,
} from '@/packages/survey-form-package/src/types';
import { Input } from '@/packages/survey-form-package/src/components/ui/input';
import { Label } from '@/packages/survey-form-package/src/components/ui/label';
import { Card } from '@/packages/survey-form-package/src/components/ui/card';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import { themes } from '@/packages/survey-form-package/src/themes';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';

// Ivy's date of birth step. Same value (MM-DD-YYYY), input mask, patient update
// on blur and auto-skip as the portal's built-in step, laid out like the intake.

// ============================================================================
// Enrollment module (only the methods this block calls)
// ============================================================================
interface EnrollmentModule {
  getPatientAuthStorageKey?: () => string;
  getStoredPatientAuth?: (storageKey?: string) => { patient?: { dateOfBirth?: string | null } | null } | null;
  updatePatientField?: (field: string, value: unknown, storageKey?: string) => Promise<unknown>;
}

const getEnrollmentModule = (customData: unknown): EnrollmentModule | undefined => {
  const data = customData as
    | { emrEnrollmentUtils?: EnrollmentModule; enrollmentModule?: EnrollmentModule }
    | undefined;
  return data?.emrEnrollmentUtils ?? data?.enrollmentModule;
};

// ============================================================================
// Copy and helpers
// ============================================================================
const DEFAULTS = {
  fieldName: 'dob',
  // Optional line above the question, off by default so the step opens with the question like BMI
  introText: '',
  introHighlight: '',
  introTextAfter: '',
  question: 'What is your date of birth?',
  description: 'This helps us understand your body complexity and hormones so we can assess you better.',
  label: 'Date of birth',
  placeholder: 'MM-DD-YYYY',
};

const DATE_LENGTH = 10;

// Keys that pass the digits-only filter: backspace, tab, escape, enter, delete and arrows.
const CONTROL_KEY_CODES = [8, 9, 27, 13, 46, 37, 38, 39, 40];
// Select all, copy, paste and cut with Ctrl or Cmd.
const SHORTCUT_KEY_CODES = [65, 67, 86, 88];

// Blocks that already skipped themselves in this page session.
const autoSkippedBlocks = new Set<string>();

const textOr = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

const gradientText = (theme: ThemeDefinition): React.CSSProperties => ({
  background: `linear-gradient(to right, ${theme.colors.secondary}, ${theme.colors.primary})`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
});

// Digits to MM-DD-YYYY as they are typed.
const formatDate = (input: string): string => {
  const digits = input.replace(/\D/g, '');
  if (digits.length > 4) return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 8)}`;
  if (digits.length > 2) return `${digits.slice(0, 2)}-${digits.slice(2, 4)}`;
  return digits;
};

// ============================================================================
// Builder settings
// ============================================================================
const SettingsField: React.FC<{
  id: string;
  label: string;
  value: unknown;
  placeholder?: string;
  onChange: (value: string) => void;
}> = ({ id, label, value, placeholder, onChange }) => (
  <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <Input
      id={id}
      value={typeof value === 'string' ? value : ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
);

const IvyDobFormFields: React.FC<ContentBlockItemProps> = ({ data, onUpdate }) => {
  const handle = (field: string, value: unknown) => onUpdate?.({ ...data, [field]: value });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <SettingsField
          id="fieldName"
          label="Field Name"
          value={data.fieldName}
          placeholder={DEFAULTS.fieldName}
          onChange={(v) => handle('fieldName', v)}
        />
        <p className="text-xs text-muted-foreground">Unique identifier for storing responses</p>
      </div>
      <SettingsField
        id="introText"
        label="Intro Text"
        value={data.introText}
        placeholder={DEFAULTS.introText}
        onChange={(v) => handle('introText', v)}
      />
      <SettingsField
        id="introHighlight"
        label="Intro Highlight"
        value={data.introHighlight}
        placeholder={DEFAULTS.introHighlight}
        onChange={(v) => handle('introHighlight', v)}
      />
      <SettingsField
        id="introTextAfter"
        label="Intro Text After Highlight"
        value={data.introTextAfter}
        placeholder={DEFAULTS.introTextAfter}
        onChange={(v) => handle('introTextAfter', v)}
      />
      <SettingsField
        id="question"
        label="Question"
        value={data.question}
        placeholder={DEFAULTS.question}
        onChange={(v) => handle('question', v)}
      />
      <SettingsField
        id="description"
        label="Description/Help Text"
        value={data.description}
        placeholder="This helps us understand your body..."
        onChange={(v) => handle('description', v)}
      />
      <SettingsField
        id="label"
        label="Input Label"
        value={data.label}
        placeholder={DEFAULTS.label}
        onChange={(v) => handle('label', v)}
      />
      <SettingsField
        id="placeholder"
        label="Input Placeholder"
        value={data.placeholder}
        placeholder={DEFAULTS.placeholder}
        onChange={(v) => handle('placeholder', v)}
      />
    </div>
  );
};

const IvyDobItem: React.FC<ContentBlockItemProps> = ({ data }) => (
  <Card className="space-y-3 p-4">
    {(data.introText || data.introHighlight || data.introTextAfter) && (
      <p className="text-sm text-muted-foreground">
        {textOr(data.introText, DEFAULTS.introText)} {textOr(data.introHighlight, DEFAULTS.introHighlight)}
        {textOr(data.introTextAfter, DEFAULTS.introTextAfter)}
      </p>
    )}
    <p className="text-base font-semibold">{textOr(data.question, DEFAULTS.question)}</p>
    <div className="pt-2">
      <Label>{textOr(data.label, DEFAULTS.label)}</Label>
      <Input disabled placeholder={textOr(data.placeholder, DEFAULTS.placeholder)} className="mt-1" />
    </div>
  </Card>
);

const IvyDobPreview: React.FC = () => (
  <div className="w-full flex items-center justify-center py-1">
    <div className="w-4/5 border rounded-md p-2 text-xs text-muted-foreground bg-muted/30">Ivy Date of Birth</div>
  </div>
);

// ============================================================================
// Renderer
// ============================================================================
const IvyDobRenderer = forwardRef<HTMLInputElement, BlockRendererProps>(
  ({ block, value, onChange, onBlur, error, disabled, theme: themeProp }, ref) => {
    const theme = themeProp ?? themes.default;
    const { customData, goToNextBlock, setValue } = useSurveyForm();
    const enrollmentModule = getEnrollmentModule(customData);
    const storageKey = enrollmentModule?.getPatientAuthStorageKey?.();
    const fieldName = textOr(block.fieldName, '') || DEFAULTS.fieldName;
    const current = typeof value === 'string' ? value : '';
    const hasCheckedPatient = useRef(false);
    const [isUpdating, setIsUpdating] = useState(false);

    // Skip the step when the signed-in patient already has a date of birth on file.
    useEffect(() => {
      if (!enrollmentModule || hasCheckedPatient.current) return;
      hasCheckedPatient.current = true;
      try {
        const skipKey = `${fieldName}_${storageKey}`;
        if (autoSkippedBlocks.has(skipKey)) return;
        const dateOfBirth = enrollmentModule.getStoredPatientAuth?.(storageKey)?.patient?.dateOfBirth;
        if (!dateOfBirth) return;
        setValue(fieldName, dateOfBirth);
        autoSkippedBlocks.add(skipKey);
        setTimeout(() => goToNextBlock({ [fieldName]: dateOfBirth }), 50);
      } catch {
        // Unreadable stored patient data: show the step as usual.
      }
      // Runs once per mount, like the built-in step.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enrollmentModule, storageKey, fieldName]);

    const handleBlur = async () => {
      onBlur?.();
      if (!enrollmentModule?.updatePatientField || current.length !== DATE_LENGTH || isUpdating) return;
      setIsUpdating(true);
      try {
        await enrollmentModule.updatePatientField('dateOfBirth', current, storageKey);
      } catch {
        // The answer stays in the form and is submitted with it; the patient record write is best-effort, as in the built-in step.
      } finally {
        setIsUpdating(false);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      if (next.length < current.length) {
        // Deleting the character after a dash removes the dash too.
        if (current.endsWith('-') && next.length === current.length - 1) {
          onChange?.(next.slice(0, -1));
          return;
        }
        onChange?.(next);
        return;
      }
      const formatted = formatDate(next);
      if (formatted.length <= DATE_LENGTH) onChange?.(formatted);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (CONTROL_KEY_CODES.includes(e.keyCode)) return;
      if (SHORTCUT_KEY_CODES.includes(e.keyCode) && (e.ctrlKey || e.metaKey)) return;
      const isTopRowDigit = !e.shiftKey && e.keyCode >= 48 && e.keyCode <= 57;
      const isKeypadDigit = e.keyCode >= 96 && e.keyCode <= 105;
      if (!isTopRowDigit && !isKeypadDigit) e.preventDefault();
    };

    const introText = textOr(block.introText, DEFAULTS.introText);
    const introHighlight = textOr(block.introHighlight, DEFAULTS.introHighlight);
    const introTextAfter = textOr(block.introTextAfter, DEFAULTS.introTextAfter);
    const question = textOr(block.question, DEFAULTS.question);
    const description = textOr(block.description, DEFAULTS.description);
    const label = textOr(block.label, DEFAULTS.label);
    const placeholder = textOr(block.placeholder, DEFAULTS.placeholder);

    return (
      <div className="w-full min-w-0 flex flex-col gap-6 text-left">
        {(introText || introHighlight || introTextAfter) && (
          <h2 className={cn(theme.title, 'text-left')} style={{ fontSize: 20, lineHeight: 1.3 }}>
            {introText}
            {introText && introHighlight ? ' ' : ''}
            {introHighlight && <span style={gradientText(theme)}>{introHighlight}</span>}
            {introTextAfter}
          </h2>
        )}

        <div className="flex flex-col gap-4">
          {(question || description) && (
            <div className="flex flex-col gap-2">
              {question && <h3 className={cn(theme.field.label, 'mb-0')}>{question}</h3>}
              {description && <p className={cn(theme.field.description, 'mt-0')}>{description}</p>}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {label && (
              <Label htmlFor={fieldName} className={cn(theme.field.label, 'mb-0', 'text-base leading-6')}>
                {label}
              </Label>
            )}
            <Input
              id={fieldName}
              ref={ref}
              type="text"
              inputMode="numeric"
              name={fieldName}
              placeholder={placeholder}
              value={current}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              disabled={Boolean(disabled) || isUpdating}
              maxLength={DATE_LENGTH}
              aria-label={label ? undefined : question || DEFAULTS.label}
              aria-invalid={!!error}
              className={cn('transition-colors', error && 'border-destructive', theme.field.input)}
            />
            {error && <div className={cn('text-sm font-medium', theme.field.error)}>{String(error)}</div>}
          </div>
        </div>
      </div>
    );
  },
);

IvyDobRenderer.displayName = 'IvyDobInformationRenderer';

// ============================================================================
// Block definition
// ============================================================================
export const IvyDobInformationBlock: BlockDefinition = {
  type: 'ivyDobInformation',
  name: 'Ivy Date of Birth',
  description: 'A masked MM-DD-YYYY date of birth input, laid out like the intake questions.',
  icon: <Calendar className="w-4 h-4" />,
  defaultData: {
    type: 'ivyDobInformation',
    ...DEFAULTS,
    required: true,
  },
  renderItem: (props) => <IvyDobItem {...props} />,
  renderFormFields: (props) => <IvyDobFormFields {...props} />,
  renderPreview: () => <IvyDobPreview />,
  renderBlock: (props) => <IvyDobRenderer {...props} />,
  validate: (data: BlockData) => (data.fieldName ? null : 'Field name is required'),
  validateValue: (value: unknown, data: BlockData) => {
    if (data.required && !value) return 'Oops! Please check your date of birth (MM-DD-YYYY).';
    if (!value) return null;
    const text = String(value);
    if (text.length !== DATE_LENGTH) return 'Oops! Please check your date of birth (MM-DD-YYYY).';
    const parts = text.split('-');
    if (parts.length !== 3) return 'Oops! Please check your date of birth (MM-DD-YYYY).';
    const month = parseInt(parts[0], 10);
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (month < 1 || month > 12) return 'Oops! Month must be between 01 and 12.';
    if (day < 1 || day > 31) return 'Oops! Day must be between 01 and 31.';
    if (year < 1900 || year > new Date().getFullYear()) return 'Oops! Please check the year.';
    return null;
  },
  outputSchema: { type: 'string' },
};

export default IvyDobInformationBlock;