import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Calculator } from 'lucide-react';
import type {
  BlockData,
  BlockDefinition,
  BlockRendererProps,
  ContentBlockItemProps,
} from '@/packages/survey-form-package/src/types';
import { Input } from '@/packages/survey-form-package/src/components/ui/input';
import { Label } from '@/packages/survey-form-package/src/components/ui/label';
import { Card } from '@/packages/survey-form-package/src/components/ui/card';
import { Switch } from '@/packages/survey-form-package/src/components/ui/switch';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import { themes } from '@/packages/survey-form-package/src/themes';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';

// Ivy's BMI step. Same value, patient updates and auto-skip as the portal's
// built-in height and weight step, laid out like the intake questions:
// question and helper text on the left, the inputs, then a small BMI result.

// ============================================================================
// Enrollment module (only the methods this block calls)
// ============================================================================
interface StoredPatient {
  height?: number | string | null;
  weight?: number | string | null;
}

interface EnrollmentModule {
  getPatientAuthStorageKey?: () => string;
  getStoredPatientAuth?: (storageKey?: string) => { patient?: StoredPatient | null } | null;
  updatePatientField?: (field: string, value: unknown, storageKey?: string) => Promise<unknown>;
  inchesToFeetInches?: (totalInches: number) => { feet: number; inches: number };
  feetInchesToInches?: (feet: number, inches: number) => number;
  isTokenValidated?: () => boolean;
  setPendingVitalData?: (data: Record<string, unknown>) => void;
}

const getEnrollmentModule = (customData: unknown): EnrollmentModule | undefined => {
  const data = customData as
    | { emrEnrollmentUtils?: EnrollmentModule; enrollmentModule?: EnrollmentModule }
    | undefined;
  return data?.emrEnrollmentUtils ?? data?.enrollmentModule;
};

// ============================================================================
// Value and helpers
// ============================================================================
type Entry = number | string;

interface BmiValue {
  feet: Entry;
  inches: Entry;
  weight: Entry;
  bmi: number | null;
}

const DEFAULTS = {
  fieldName: 'bmi',
  title: "Let's calculate",
  titleHighlight: 'your BMI.',
  description:
    'Body Mass Index (BMI) helps determine eligibility for weight loss medication and assess weight-related health risks.',
  heightLabel: 'Height',
  weightLabel: 'Weight (lbs)',
  feetPlaceholder: '5',
  inchesPlaceholder: '8',
  weightPlaceholder: '160',
  resultLabel: 'Your BMI',
};

// Upper end of the result bar.
const MAX_BMI = 50;
const PATIENT_UPDATE_DELAY_MS = 500;

// The answer stays in the form and is submitted with it; the patient record
// write is best-effort, as in the built-in step.
const ignorePatientWriteError = () => undefined;

// Blocks that already skipped themselves in this page session.
const autoSkippedBlocks = new Set<string>();

const calculateBmi = (feet: number, inches: number, weight: number): number | null => {
  const heightMeters = (feet * 12 + (inches || 0)) * 0.0254;
  const weightKg = weight * 0.453592;
  if (heightMeters === 0 || weightKg === 0) return null;
  return Number((weightKg / (heightMeters * heightMeters)).toFixed(1));
};

const withBmi = (next: Omit<BmiValue, 'bmi'>): BmiValue => {
  const feet = Number(next.feet) || 0;
  const inches = Number(next.inches) || 0;
  const weight = Number(next.weight) || 0;
  return { ...next, bmi: feet > 0 && weight > 0 ? calculateBmi(feet, inches, weight) : null };
};

const toTotalInches = (module: EnrollmentModule, feet: number, inches: number) =>
  module.feetInchesToInches ? module.feetInchesToInches(feet, inches) : feet * 12 + inches;

const toFeetInches = (module: EnrollmentModule, totalInches: number) =>
  module.inchesToFeetInches
    ? module.inchesToFeetInches(totalInches)
    : { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };

const textOr = (value: unknown, fallback: string): string =>
  typeof value === 'string' ? value : fallback;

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

const IvyBmiFormFields: React.FC<ContentBlockItemProps> = ({ data, onUpdate }) => {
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
      <SettingsField id="title" label="Title" value={data.title} placeholder={DEFAULTS.title} onChange={(v) => handle('title', v)} />
      <SettingsField
        id="titleHighlight"
        label="Title Highlight"
        value={data.titleHighlight}
        placeholder={DEFAULTS.titleHighlight}
        onChange={(v) => handle('titleHighlight', v)}
      />
      <SettingsField
        id="description"
        label="Description"
        value={data.description}
        placeholder="Body Mass Index (BMI) helps determine..."
        onChange={(v) => handle('description', v)}
      />
      <div className="grid grid-cols-2 gap-4">
        <SettingsField
          id="heightLabel"
          label="Height Label"
          value={data.heightLabel}
          placeholder={DEFAULTS.heightLabel}
          onChange={(v) => handle('heightLabel', v)}
        />
        <SettingsField
          id="weightLabel"
          label="Weight Label"
          value={data.weightLabel}
          placeholder={DEFAULTS.weightLabel}
          onChange={(v) => handle('weightLabel', v)}
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <SettingsField
          id="feetPlaceholder"
          label="Feet Placeholder"
          value={data.feetPlaceholder}
          placeholder={DEFAULTS.feetPlaceholder}
          onChange={(v) => handle('feetPlaceholder', v)}
        />
        <SettingsField
          id="inchesPlaceholder"
          label="Inches Placeholder"
          value={data.inchesPlaceholder}
          placeholder={DEFAULTS.inchesPlaceholder}
          onChange={(v) => handle('inchesPlaceholder', v)}
        />
        <SettingsField
          id="weightPlaceholder"
          label="Weight Placeholder"
          value={data.weightPlaceholder}
          placeholder={DEFAULTS.weightPlaceholder}
          onChange={(v) => handle('weightPlaceholder', v)}
        />
      </div>
      <SettingsField
        id="resultLabel"
        label="BMI Result Label"
        value={data.resultLabel}
        placeholder={DEFAULTS.resultLabel}
        onChange={(v) => handle('resultLabel', v)}
      />
      <div className="flex items-center gap-2">
        <Switch
          id="showBmiChart"
          checked={data.showBmiChart !== false}
          onCheckedChange={(checked) => handle('showBmiChart', checked)}
        />
        <Label htmlFor="showBmiChart" className="text-sm">
          Show BMI result
        </Label>
      </div>
    </div>
  );
};

const IvyBmiItem: React.FC<ContentBlockItemProps> = ({ data }) => (
  <Card className="p-4 space-y-3">
    <h2 className="text-lg font-semibold">
      {textOr(data.title, DEFAULTS.title)} {textOr(data.titleHighlight, DEFAULTS.titleHighlight)}
    </h2>
    <p className="text-sm text-muted-foreground">{textOr(data.description, DEFAULTS.description)}</p>
    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
      <div className="space-y-1">
        <Label>{textOr(data.heightLabel, DEFAULTS.heightLabel)} (ft)</Label>
        <Input disabled placeholder={textOr(data.feetPlaceholder, DEFAULTS.feetPlaceholder)} />
      </div>
      <div className="space-y-1">
        <Label>{textOr(data.heightLabel, DEFAULTS.heightLabel)} (in)</Label>
        <Input disabled placeholder={textOr(data.inchesPlaceholder, DEFAULTS.inchesPlaceholder)} />
      </div>
      <div className="space-y-1 col-span-2">
        <Label>{textOr(data.weightLabel, DEFAULTS.weightLabel)}</Label>
        <Input disabled placeholder={textOr(data.weightPlaceholder, DEFAULTS.weightPlaceholder)} />
      </div>
    </div>
    {data.showBmiChart !== false && (
      <p className="text-sm text-muted-foreground">{textOr(data.resultLabel, DEFAULTS.resultLabel)}: shown here</p>
    )}
  </Card>
);

const IvyBmiPreview: React.FC = () => (
  <div className="w-full flex items-center justify-center py-1">
    <div className="w-4/5 border rounded-md p-2 text-xs text-muted-foreground bg-muted/30">
      Ivy BMI (height and weight)
    </div>
  </div>
);

// ============================================================================
// Renderer
// ============================================================================
const IvyBmiRenderer = forwardRef<HTMLDivElement, BlockRendererProps>(
  ({ block, theme: themeProp, onChange, error }, ref) => {
    const theme = themeProp ?? themes.default;
    const { values, customData, goToNextBlock, setValue } = useSurveyForm();
    const enrollmentModule = getEnrollmentModule(customData);
    const storageKey = enrollmentModule?.getPatientAuthStorageKey?.();
    const fieldName = textOr(block.fieldName, '') || DEFAULTS.fieldName;

    const saved = (values?.[fieldName] ?? {}) as Partial<BmiValue>;
    const [bmiValue, setBmiValue] = useState<BmiValue>({
      feet: saved.feet || '',
      inches: saved.inches ?? '',
      weight: saved.weight ?? '',
      bmi: saved.bmi ?? null,
    });
    const latestValue = useRef(bmiValue);
    const [hasInteracted, setHasInteracted] = useState(false);
    const hasCheckedPatient = useRef(false);
    const updateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pendingUpdate = useRef<(() => void) | null>(null);

    const applyValue = (next: BmiValue) => {
      latestValue.current = next;
      setBmiValue(next);
    };

    // Fill in and skip the step when the signed-in patient already has height and weight.
    useEffect(() => {
      if (!enrollmentModule || hasCheckedPatient.current) return;
      hasCheckedPatient.current = true;
      try {
        const skipKey = `${fieldName}_${storageKey}`;
        if (autoSkippedBlocks.has(skipKey)) return;
        const patient = enrollmentModule.getStoredPatientAuth?.(storageKey)?.patient;
        if (!patient) return;

        const next: BmiValue = { ...latestValue.current };
        let complete = true;
        if (patient.height) {
          const { feet, inches } = toFeetInches(enrollmentModule, Number(patient.height));
          next.feet = feet;
          next.inches = inches;
        } else {
          complete = false;
        }
        if (patient.weight) {
          next.weight = Number(patient.weight);
        } else {
          complete = false;
        }
        if (next.feet && next.weight) {
          next.bmi = calculateBmi(Number(next.feet), Number(next.inches) || 0, Number(next.weight));
        }
        applyValue(next);
        setValue(fieldName, next);

        if (complete) {
          autoSkippedBlocks.add(skipKey);
          enrollmentModule.setPendingVitalData?.({
            height: toTotalInches(enrollmentModule, Number(next.feet), Number(next.inches) || 0),
            height_unit: 'in',
            weight: Number(next.weight),
            weight_unit: 'lbs',
          });
          setTimeout(() => goToNextBlock({ [fieldName]: next }), 50);
        }
      } catch {
        // Unreadable stored patient data: show the step as usual.
      }
      // Runs once per mount, like the built-in step.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enrollmentModule, storageKey, fieldName]);

    const sendPatientUpdate = useCallback(
      (next: BmiValue) => {
        if (!enrollmentModule) return;
        pendingUpdate.current = null;
        updateTimer.current = null;
        const vitals: Record<string, unknown> = {};
        const feet = Number(next.feet) || 0;
        const inches = Number(next.inches) || 0;
        const weight = Number(next.weight) || 0;
        if (feet > 0) {
          const height = toTotalInches(enrollmentModule, feet, inches);
          vitals.height = height;
          vitals.height_unit = 'in';
          enrollmentModule
            .updatePatientField?.('height', height, storageKey)
            ?.catch(ignorePatientWriteError);
        }
        if (weight > 0) {
          vitals.weight = weight;
          vitals.weight_unit = 'lbs';
          enrollmentModule
            .updatePatientField?.('weight', weight, storageKey)
            ?.catch(ignorePatientWriteError);
        }
        if (Object.keys(vitals).length > 0) enrollmentModule.setPendingVitalData?.(vitals);
      },
      [enrollmentModule, storageKey],
    );

    const updateField = (key: 'feet' | 'inches' | 'weight', entry: string) => {
      setHasInteracted(true);
      const next = withBmi({ ...latestValue.current, [key]: entry });
      applyValue(next);
      onChange?.(next);

      if (!enrollmentModule) return;
      if (updateTimer.current) clearTimeout(updateTimer.current);
      const send = () => sendPatientUpdate(next);
      pendingUpdate.current = send;
      // Before the login code is checked the module only queues the data, so send it at once.
      const tokenValidated = enrollmentModule.isTokenValidated ? enrollmentModule.isTokenValidated() : true;
      if (tokenValidated) {
        updateTimer.current = setTimeout(send, PATIENT_UPDATE_DELAY_MS);
      } else {
        send();
      }
    };

    // Send a waiting update when the step closes.
    useEffect(
      () => () => {
        if (updateTimer.current) clearTimeout(updateTimer.current);
        pendingUpdate.current?.();
      },
      [],
    );

    const title = textOr(block.title, DEFAULTS.title);
    const titleHighlight = textOr(block.titleHighlight, DEFAULTS.titleHighlight);
    const description = textOr(block.description, DEFAULTS.description);
    const heightLabel = textOr(block.heightLabel, '') || DEFAULTS.heightLabel;
    const weightLabel = textOr(block.weightLabel, '') || DEFAULTS.weightLabel;
    const resultLabel = textOr(block.resultLabel, DEFAULTS.resultLabel);
    const showResult = block.showBmiChart !== false;
    const bmiProgress = Math.min((bmiValue.bmi || 0) / MAX_BMI, 1) * 100;
    // In a form whose errors wait for Next (its theme marks them with ivy-field-error), the layout hides the
    // message until Next is tapped, so it is rendered even before the patient has typed. Elsewhere it still
    // waits for the first entry. The field the message is about gets marked so the layout can highlight it.
    const errorsWaitForNext = String(theme.field.error ?? '').includes('ivy-field-error');
    const showError = !!error && (hasInteracted || errorsWaitForNext);
    const heightInvalid = showError && !(Number(bmiValue.feet) > 0);
    const weightInvalid = showError && !heightInvalid && !(Number(bmiValue.weight) > 0);

    return (
      <div ref={ref} className="w-full min-w-0 flex flex-col gap-6 text-left">
        {(title || titleHighlight || description) && (
          <div className="flex flex-col gap-2">
            {(title || titleHighlight) && (
              <h2 className={cn(theme.field.label, 'mb-0')}>
                {title}
                {title && titleHighlight ? ' ' : ''}
                {titleHighlight}
              </h2>
            )}
            {description && <p className={cn(theme.field.description, 'mt-0')}>{description}</p>}
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-6">
          <div className="flex flex-col gap-2 min-w-0">
            <Label htmlFor={`${fieldName}.feet`} className={cn(theme.field.label, 'text-base leading-6')}>
              {heightLabel} (ft)
            </Label>
            <Input
              id={`${fieldName}.feet`}
              type="number"
              inputMode="numeric"
              placeholder={textOr(block.feetPlaceholder, DEFAULTS.feetPlaceholder)}
              value={bmiValue.feet}
              onChange={(e) => updateField('feet', e.target.value)}
              aria-invalid={heightInvalid}
              className={cn(theme.field.input)}
            />
          </div>
          <div className="flex flex-col gap-2 min-w-0">
            <Label htmlFor={`${fieldName}.inches`} className={cn(theme.field.label, 'text-base leading-6')}>
              {heightLabel} (in)
            </Label>
            <Input
              id={`${fieldName}.inches`}
              type="number"
              inputMode="numeric"
              placeholder={textOr(block.inchesPlaceholder, DEFAULTS.inchesPlaceholder)}
              value={bmiValue.inches}
              onChange={(e) => updateField('inches', e.target.value)}
              className={cn(theme.field.input)}
            />
          </div>
          <div className="flex flex-col gap-2 col-span-2 min-w-0">
            <Label htmlFor={`${fieldName}.weight`} className={cn(theme.field.label, 'text-base leading-6')}>
              {weightLabel}
            </Label>
            <Input
              id={`${fieldName}.weight`}
              type="number"
              inputMode="decimal"
              placeholder={textOr(block.weightPlaceholder, DEFAULTS.weightPlaceholder)}
              value={bmiValue.weight}
              onChange={(e) => updateField('weight', e.target.value)}
              aria-invalid={weightInvalid}
              className={cn(theme.field.input)}
            />
          </div>
        </div>

        {showResult && (
          <div className="w-full py-2" aria-live="polite">
            <div className="flex items-center justify-between gap-4">
              <span className={cn(theme.field.label, 'text-base leading-6')}>{resultLabel}</span>
              <span
                className="font-medium"
                style={{
                  fontFamily: theme.fonts?.heading,
                  fontSize: 24,
                  lineHeight: '32px',
                  color: theme.colors.text,
                }}
              >
                {bmiValue.bmi != null ? bmiValue.bmi.toFixed(1) : '0'}
              </span>
            </div>
            <div
              className="mt-3 w-full overflow-hidden rounded-full"
              style={{ height: 6, backgroundColor: theme.colors.border }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${bmiProgress}%`,
                  background: `linear-gradient(to right, ${theme.colors.secondary}, ${theme.colors.primary})`,
                  transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              />
            </div>
          </div>
        )}

        {showError && (
          <div className={cn('text-sm font-medium', theme.field.error)}>{String(error)}</div>
        )}
      </div>
    );
  },
);

IvyBmiRenderer.displayName = 'IvyBmiInformationRenderer';

// ============================================================================
// Block definition
// ============================================================================
export const IvyBmiInformationBlock: BlockDefinition = {
  type: 'ivyBmiInformation',
  name: 'Ivy BMI',
  description: 'Height and weight with a BMI result, laid out like the intake questions.',
  icon: <Calculator className="w-4 h-4" />,
  defaultData: {
    type: 'ivyBmiInformation',
    ...DEFAULTS,
    showBmiChart: true,
  },
  renderItem: (props) => <IvyBmiItem {...props} />,
  renderFormFields: (props) => <IvyBmiFormFields {...props} />,
  renderPreview: () => <IvyBmiPreview />,
  renderBlock: (props) => <IvyBmiRenderer {...props} />,
  validate: (data: BlockData) => (data.fieldName ? null : 'Field name is required'),
  validateValue: (value: Partial<BmiValue> | undefined, data: BlockData) => {
    if (!value?.feet) return `${data.heightLabel || 'Height'} is required.`;
    if (!value?.weight) return `${data.weightLabel || 'Weight'} is required.`;
    if (Number(value.feet) <= 0) return 'Please enter a valid height.';
    if (Number(value.weight) <= 0) return 'Please enter a valid weight.';
    return null;
  },
  outputSchema: {
    type: 'object',
    properties: {
      feet: { type: 'number', optional: true, description: 'Height feet' },
      inches: { type: 'number', optional: true, description: 'Height inches' },
      weight: { type: 'number', optional: true, description: 'Weight in lbs' },
      bmi: { type: 'number', optional: true, description: 'Calculated BMI' },
    },
  },
};

export default IvyBmiInformationBlock;