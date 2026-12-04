// Patient Information: signs the patient in with an emailed code.
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useBlockOperation } from '@/packages/survey-form-package/src/hooks/useBlockOperation';
import {
  ArrowRight,
  Loader2,
  Mail,
  AlertCircle,
  Check,
  Shield,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import type {
  BlockDefinition,
  ContentBlockItemProps,
  BlockRendererProps,
  BlockData,
  ThemeDefinition,
} from '@/packages/survey-form-package/src/types';

import { themes } from '@/packages/survey-form-package/src/themes';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';
import { Input } from '@/packages/survey-form-package/src/components/ui/input';
import { Label } from '@/packages/survey-form-package/src/components/ui/label';
import { Card } from '@/packages/survey-form-package/src/components/ui/card';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/packages/survey-form-package/src/components/ui/select';
import {
  Alert,
  AlertDescription,
} from '@/packages/survey-form-package/src/components/ui/alert';
import {
  RadioGroup,
  RadioGroupItem,
} from '@/packages/survey-form-package/src/components/ui/radio-group';
// @ts-ignore
import { EnrollmentModuleTypes, type EnrollmentModule } from '@/lib/enrollment-wrapper';

// ============================================================================
// CONSTANTS
// ============================================================================

const RESEND_COOLDOWN_SECONDS = 30;
const MAX_RESEND_ATTEMPTS = 3;
const COOLDOWN_DURATION_MS = 10 * 60 * 1000; // 10 minutes
const OTP_LENGTH = 6;

const INNER_BUTTON_SHADOW =
  'inset 0 -8px 9.9px rgba(0, 0, 0, 0.25), inset 0 5px 8.8px rgba(255, 255, 255, 0.25)';

const BUTTON_STYLES = {
  primary: {
    backgroundColor: '#1c1c1c',
    boxShadow: '0 14px 26px #1c1c1c2e',
  },
  secondary: {
    backgroundColor: 'white',
    boxShadow:
      'inset 0 5px 8.8px rgba(255, 255, 255, 0.25), inset 0 -8px 9.9px rgba(0, 0, 0, 0.25)',
  },
} as const;

const DEFAULT_URLS = {
  termsOfService: 'https://www.ivyrx.com/terms-of-service',
  privacyPolicy: 'https://www.ivyrx.com/privacy-policy',
  consentToTelehealth: 'https://app.ivyrx.com/policy/consent-to-telehealth?id=3363',
} as const;

// Track which blocks have auto-skipped in this page session (clears on page reload)
const autoSkippedBlocks = new Set<string>();

// ============================================================================
// TYPES
// ============================================================================

type AuthStep = 'info' | 'otp' | 'collect';

type TouchedFields = {
  firstName: boolean;
  lastName: boolean;
  email: boolean;
  phone: boolean;
  privacyAgreed: boolean;
};

type PatientFormValue = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  privacyAgreed: boolean;
  promotionalEmailOptIn?: boolean;
  accountTextOptIn?: boolean;
  marketingTextOptIn?: boolean;
};

type ConsentPreferences = {
  promotionalEmailOptIn: boolean;
  accountTextOptIn: boolean;
  marketingTextOptIn: boolean;
};

type PatientInformationRendererProps = Omit<
  BlockRendererProps,
  'error' | 'value' | 'onChange'
> & {
  error?: Partial<Record<keyof PatientFormValue, string>>;
  value?: PatientFormValue;
  onChange?: (value: PatientFormValue) => void;
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const getNestedValue = (obj: Record<string, unknown>, path: string): unknown =>
  path.split('.').reduce<unknown>((current, key) => {
    if (current && typeof current === 'object' && key in current) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);

const formatPhoneNumber = (value: string): string => {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (!digits) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};

const validateEmail = (email: string): boolean =>
  /^[^\s@]+@([\w-]+\.)+[\w-]{2,}$/.test(email);

const validatePhone = (phone: string): boolean =>
  phone.replace(/\D/g, '').length === 10;

const createEmptyFormData = (): EnrollmentModuleTypes.PatientAuthFormData => ({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  otp: '',
  password: '',
  middleName: '',
  gender: '',
  genderBiological: '',
  dateOfBirth: '',
  height: '',
  weight: '',
});

const LEGACY_DEFAULT_TITLE = 'How can we stay in touch?';
const LEGACY_DEFAULT_DESCRIPTION = 'We use your number only when it matters.';
const DEFAULT_INFO_TITLE = 'How can you be reached if necessary?';
const DEFAULT_INFO_DESCRIPTION =
  'Our medical teams and pharmacy use text and email for patient communication.';

// Age in whole years from MM-DD-YYYY, MM/DD/YYYY or YYYY-MM-DD; null when the date can't be read.
const ageFromDateOfBirth = (dateOfBirth: unknown): number | null => {
  if (typeof dateOfBirth !== 'string') return null;
  const text = dateOfBirth.trim();
  const us = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const [year, month, day] = us
    ? [Number(us[3]), Number(us[1]), Number(us[2])]
    : iso
      ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
      : [NaN, NaN, NaN];
  if (!year || !month || !day || month > 12 || day > 31) return null;
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age >= 0 && age < 130 ? age : null;
};

// SMS needs the patient to be 18 or older, so text consent is always off for anyone younger.
const withSmsAgeGate = (preferences: ConsentPreferences, isUnder18: boolean): ConsentPreferences =>
  isUnder18 ? { ...preferences, accountTextOptIn: false, marketingTextOptIn: false } : preferences;

// The platform tracks marketing consent from any answer holding these two keys.
const toMarketingConsents = (preferences: ConsentPreferences) => ({
  email_consent: preferences.promotionalEmailOptIn,
  sms_consent: preferences.marketingTextOptIn,
});

const getConsentCopy = (companyName: string) => ({
  legal:
    'By continuing, you understand that your information is protected by HIPAA and agree to the ',
  promotionalEmail: `I want to receive discounts and promotional email from ${companyName}.`,
  promotionalEmailFootnote: `By checking this box and continuing, you agree that ${companyName} may send you discount and promotional email. You may unsubscribe at any time. Consent is not required for purchase.`,
  accountText: `I want to receive account-related text messages from ${companyName}.`,
  accountTextFootnote: `By checking this box and continuing, I agree to receive account-related and informational text messages from ${companyName}, such as alerts, reminders or notifications. Message frequency varies. Message and data rates may apply. Reply STOP to opt out and HELP for help. Consent is not required for purchase.`,
  marketingText: `I want to receive marketing texts from ${companyName}.`,
  smsUnder18: `You must be 18 years of age or older to receive SMS communications from ${companyName}. SMS enrollment is unavailable based on the date of birth provided.`,
  marketingTextFootnote: `By entering your phone number and checking the above box, you consent to ${companyName} calling or sending text messages to you for the purpose of verifying your phone number, ensuring patient safety, and for any other lawful purposes related to your ${companyName} account in use of our services. This includes cart/browser reminders, marketing promotions, order confirmations, shipment notifications, and messages from your provider. You must be 18 or older to opt in. Message and data rates may apply. Message frequency varies. Reply HELP for assistance or STOP to opt out.`,
});

type ConsentLinks = { termsUrl: string; privacyUrl: string; telehealthUrl: string };

/** The three consent footnotes, word for word as approved for Customer.io; links render as text in the builder preview. */
const ConsentFootnotes: React.FC<{
  copy: ReturnType<typeof getConsentCopy>;
  links?: ConsentLinks;
  linkColor?: string;
  hideSms?: boolean;
}> = ({ copy, links, linkColor, hideSms }) => {
  const link = (href: string | undefined, text: string) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: linkColor }}>
        {text}
      </a>
    ) : (
      <span className="underline">{text}</span>
    );
  return (
    <>
      <p>
        {`†${copy.promotionalEmailFootnote} See our `}
        {link(links?.privacyUrl, 'Privacy Policy')}.
      </p>
      {hideSms ? null : (
        <>
          <p>
            {`*${copy.accountTextFootnote} See our `}
            {link(links?.telehealthUrl, 'Consent to Telehealth')} and {link(links?.privacyUrl, 'Privacy Policy')}.
          </p>
          <p>
            {`**${copy.marketingTextFootnote} `}
            {link(links?.termsUrl, 'Terms of Service')}, {link(links?.privacyUrl, 'Privacy Policy')}.
          </p>
        </>
      )}
    </>
  );
};

const resolveInfoTitle = (configuredTitle: string | undefined): string => {
  return configuredTitle && configuredTitle !== LEGACY_DEFAULT_TITLE
    ? configuredTitle
    : DEFAULT_INFO_TITLE;
};

const resolveInfoDescription = (configuredDescription: string | undefined) =>
  configuredDescription && configuredDescription !== LEGACY_DEFAULT_DESCRIPTION
    ? configuredDescription
    : DEFAULT_INFO_DESCRIPTION;

// ============================================================================
// REUSABLE UI COMPONENTS
// ============================================================================

const ErrorMessage: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="mb-4"
      >
        <Alert variant="destructive" className="rounded-xl ivy-own-error-box">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      </motion.div>
    </AnimatePresence>
  );
};

const ConsentCheckbox = React.memo(
  ({
    className,
    checked,
    themeConfig,
    ...props
  }: React.ComponentProps<typeof CheckboxPrimitive.Root> & {
    themeConfig: ThemeDefinition;
  }) => (
    <CheckboxPrimitive.Root
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors',
        className,
      )}
      checked={checked}
      style={{
        borderColor: checked ? 'transparent' : themeConfig.colors.border,
        background: checked
          ? `linear-gradient(103deg, ${themeConfig.colors.secondary} -5.14%, ${themeConfig.colors.primary} 92.53%)`
          : 'white',
      }}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-white">
        <Check className="h-4 w-4" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  ),
);
ConsentCheckbox.displayName = 'ConsentCheckbox';

const PrimaryButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
  className?: string;
  showArrow?: boolean;
  // Grey but still tappable, so the tap can show what is missing.
  muted?: boolean;
  themeConfig: ThemeDefinition;
}> = ({
  onClick,
  disabled,
  loading,
  children,
  className,
  showArrow = true,
  muted,
  themeConfig,
}) => {
  // Grey until the step is complete, like the checkout's buttons; a loading button stays dark.
  const grey = muted || (disabled && !loading);
  return (
  <button
    type="button"
    className={cn(
      'relative flex h-14 w-full items-center justify-center gap-2.5 overflow-hidden rounded-[49px] px-10 transition-transform focus:outline-none',
      disabled
        ? cn('cursor-not-allowed', !grey && 'opacity-60')
        : 'hover:scale-[0.995] active:scale-[0.985] cursor-pointer',
      className,
    )}
    onClick={onClick}
    disabled={disabled}
    aria-disabled={muted || undefined}
    style={grey ? { backgroundColor: 'color-mix(in srgb, var(--color-gray-900) 14%, white)' } : BUTTON_STYLES.primary}
  >
    {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
    <span
      className="text-base font-semibold leading-6 tracking-[-0.01em] text-white"
      style={grey ? { color: 'color-mix(in srgb, var(--color-gray-900) 45%, white)' } : undefined}
    >
      {children}
    </span>
    {showArrow && (
      <span
        className="flex h-6 w-6 items-center justify-center rounded-full"
        style={
          grey
            ? { background: 'color-mix(in srgb, var(--color-gray-900) 24%, white)' }
            : {
                background: `linear-gradient(103deg, ${themeConfig.colors.secondary} -5.14%, ${themeConfig.colors.primary} 92.53%)`,
              }
        }
      >
        <ArrowRight className="h-3.5 w-3.5 text-black" />
      </span>
    )}
    {/* The gloss is for the dark button only; grey stays flat, like the checkout's grey buttons. */}
    {!grey && (
      <span
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: INNER_BUTTON_SHADOW }}
      />
    )}
  </button>
  );
};

const SecondaryButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
  borderColor?: string;
}> = ({ onClick, disabled, children, className, borderColor }) => (
  <button
    type="button"
    className={cn(
      'justify-center rounded-full px-8 py-4 sm:px-10 sm:py-5',
      'text-black font-semibold text-sm sm:text-base',
      'transition-all duration-200 flex items-center gap-2.5 focus:outline-none border',
      disabled
        ? 'opacity-60 cursor-not-allowed'
        : 'hover:bg-[#d9d9d9] active:scale-[0.98] cursor-pointer',
      className,
    )}
    onClick={onClick}
    disabled={disabled}
    style={{ ...BUTTON_STYLES.secondary, borderColor }}
  >
    {children}
  </button>
);

// The theme's input is 64px tall with a 24px radius, the look of the answer rows, so fields here read as text fields
// instead: 48px tall with a 12px radius, as in the checkout. Inline, since the theme's classes would win over classes.
const FIELD_STYLE: React.CSSProperties = {
  height: 48,
  minHeight: 48,
  borderRadius: 12,
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 16,
  paddingRight: 16,
};

const FormField: React.FC<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  disabled?: boolean;
  error?: string;
  touched?: boolean;
  themeConfig: ThemeDefinition;
  type?: string;
  icon?: React.ReactNode;
  placeholder?: string;
  containerClassName?: string;
  labelClassName?: string;
  inputClassName?: string;
}> = ({
  id,
  label,
  value,
  onChange,
  onBlur,
  disabled,
  error,
  touched,
  themeConfig,
  type = 'text',
  icon,
  placeholder,
  containerClassName,
  labelClassName,
  inputClassName,
}) => {
  const hasError = touched && error;
  return (
    <div className={cn('flex flex-col gap-2', containerClassName)}>
      <label
        htmlFor={id}
        className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6', labelClassName)}
      >
        {label}
      </label>
      <div className={icon ? 'relative' : undefined}>
        {icon && (
          <div
            className="absolute left-6 top-1/2 transform -translate-y-1/2 w-6 h-6"
            style={{ color: themeConfig.colors.text }}
          >
            {icon}
          </div>
        )}
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          placeholder={placeholder}
          className={cn(
            themeConfig.field.input,
            'w-full',
            hasError && 'border-destructive',
            inputClassName,
          )}
          aria-invalid={!!hasError}
          data-ivy-invalid={hasError ? 'true' : undefined}
          style={icon ? { ...FIELD_STYLE, paddingLeft: '4rem' } : FIELD_STYLE}
        />
      </div>
      {hasError && (
        <p className="text-base font-medium text-destructive ivy-own-error">{error}</p>
      )}
    </div>
  );
};

const OTPInput: React.FC<{
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  className?: string;
  themeConfig: ThemeDefinition;
}> = ({ value, onChange, maxLength, className, themeConfig }) => {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = useCallback(
    (index: number, char: string) => {
      if (char.length > 1) {
        const pasted = char.slice(0, maxLength);
        onChange(pasted);
        inputsRef.current[Math.min(pasted.length, maxLength - 1)]?.focus();
        return;
      }

      const newValue = value.split('');
      newValue[index] = char;
      onChange(newValue.join('').slice(0, maxLength));

      if (char && index < maxLength - 1) {
        inputsRef.current[index + 1]?.focus();
      }
    },
    [value, onChange, maxLength],
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Backspace') return;

      const newValue = value.split('');
      if (!value[index] && index > 0) {
        newValue[index - 1] = '';
        onChange(newValue.join(''));
        inputsRef.current[index - 1]?.focus();
      } else if (value[index]) {
        newValue[index] = '';
        onChange(newValue.join(''));
      } else if (index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
    },
    [value, onChange],
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      e.preventDefault();
      const pastedData = e.clipboardData.getData('text').slice(0, maxLength);
      onChange(pastedData);
      inputsRef.current[
        Math.min(pastedData.length - 1, maxLength - 1)
      ]?.focus();
    },
    [onChange, maxLength],
  );

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      e.target.style.borderColor = themeConfig.colors.primary;
      e.target.style.backgroundColor = `${themeConfig.colors.primary}08`;
    },
    [themeConfig.colors.primary],
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      e.target.style.borderColor = themeConfig.colors.border;
      e.target.style.backgroundColor = 'white';
    },
    [themeConfig.colors.border],
  );

  return (
    <div className={cn('flex gap-2 sm:gap-3 justify-center', className)}>
      {Array.from({ length: maxLength }).map((_, index) => (
        <Input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={value[index] || ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className={cn(
            'w-10 h-14 text-xl sm:w-14 sm:h-20 sm:text-3xl text-center font-bold bg-white',
            'transition-all duration-300 border rounded-2xl shadow-sm',
            'hover:shadow-md hover:border-slate-300',
            'focus:shadow-xl focus:ring-0 focus:-translate-y-1 focus:z-10 outline-none',
            'disabled:opacity-50',
          )}
          style={{ borderColor: themeConfig.colors.border }}
        />
      ))}
    </div>
  );
};

const AlreadyLoggedIn: React.FC<{
  patient: {
    firstName?: string;
    first_name?: string;
    lastName?: string;
    last_name?: string;
    email?: string;
  };
  themeConfig: ThemeDefinition;
  onContinue: () => void;
  loading?: boolean;
}> = ({ patient, themeConfig, onContinue, loading }) => {
  const displayName =
    patient?.firstName ||
    patient?.first_name ||
    patient?.lastName ||
    patient?.last_name ||
    patient?.email ||
    'there';

  return (
    <div className="w-full min-w-0 mx-auto flex flex-col gap-6 sm:gap-8 items-center justify-center">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center"
        >
          <Shield className="w-10 h-10 text-green-600" />
        </motion.div>
        <div className="space-y-2">
          <h2 className={cn(themeConfig.title, 'text-2xl sm:text-3xl')}>
            Welcome back, {displayName}!
          </h2>
          <p className={cn(themeConfig.description, 'text-base')}>
            You're already securely logged in. Click continue to proceed.
          </p>
        </div>
        <PrimaryButton
          onClick={onContinue}
          disabled={loading}
          loading={loading}
          className="mt-4"
          themeConfig={themeConfig}
        >
          Next
        </PrimaryButton>
      </div>
    </div>
  );
};

// ============================================================================
// BUILDER COMPONENTS
// ============================================================================

const BuilderCheckbox: React.FC<{
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ id, label, checked, onChange }) => (
  <div className="flex items-center gap-2">
    <CheckboxPrimitive.Root
      id={id}
      className={cn(
        'peer h-4 w-4 shrink-0 rounded-sm border border-primary',
        'ring-offset-background focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        checked && 'bg-primary text-primary-foreground',
      )}
      checked={checked}
      onCheckedChange={(v) => onChange(Boolean(v))}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        <Check className="h-4 w-4" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
    <Label htmlFor={id} className="text-sm">
      {label}
    </Label>
  </div>
);

const PatientInformationForm: React.FC<ContentBlockItemProps> = ({
  data,
  onUpdate,
}) => {
  const handleChange = useCallback(
    (field: string, value: unknown) => onUpdate?.({ ...data, [field]: value }),
    [data, onUpdate],
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={data.title || ''}
          onChange={(e) => handleChange('title', e.target.value)}
          placeholder={DEFAULT_INFO_TITLE}
        />
        <p className="text-xs text-muted-foreground">
          Main heading shown to users
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          value={data.description || ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder={DEFAULT_INFO_DESCRIPTION}
        />
        <p className="text-xs text-muted-foreground">
          Subheading shown to users
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fieldName">Field Name</Label>
        <Input
          id="fieldName"
          value={data.fieldName || ''}
          onChange={(e) => handleChange('fieldName', e.target.value)}
          placeholder="patientInformation"
        />
        <p className="text-xs text-muted-foreground">
          Unique identifier for storing responses
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-sm">Auth Method</Label>
          <Select
            value={data.authMethod || 'otp'}
            onValueChange={(v) => handleChange('authMethod', v)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="otp">OTP (One-Time Password)</SelectItem>
              <SelectItem value="password">Password</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="authField">Authentication Field</Label>
          <Select
            value={data.authField || 'email'}
            onValueChange={(v) => handleChange('authField', v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Authentication Field" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="phone">Phone</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Required Fields for Profile</h4>
        <div className="grid grid-cols-2 gap-4">
          <BuilderCheckbox
            id="requireDateOfBirth"
            label="Date of Birth"
            checked={data.requireDateOfBirth ?? false}
            onChange={(v) => handleChange('requireDateOfBirth', v)}
          />
          <BuilderCheckbox
            id="requireGender"
            label="Gender"
            checked={data.requireGender ?? false}
            onChange={(v) => handleChange('requireGender', v)}
          />
          <BuilderCheckbox
            id="requireHeight"
            label="Height"
            checked={data.requireHeight ?? false}
            onChange={(v) => handleChange('requireHeight', v)}
          />
          <BuilderCheckbox
            id="requireWeight"
            label="Weight"
            checked={data.requireWeight ?? false}
            onChange={(v) => handleChange('requireWeight', v)}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Legal Links</h4>
        <div className="space-y-2">
          <Label htmlFor="termsOfServiceUrl">Terms of Service URL</Label>
          <Input
            id="termsOfServiceUrl"
            value={data.termsOfServiceUrl || ''}
            onChange={(e) => handleChange('termsOfServiceUrl', e.target.value)}
            placeholder={DEFAULT_URLS.termsOfService}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="privacyPolicyUrl">Privacy Policy URL</Label>
          <Input
            id="privacyPolicyUrl"
            value={data.privacyPolicyUrl || ''}
            onChange={(e) => handleChange('privacyPolicyUrl', e.target.value)}
            placeholder={DEFAULT_URLS.privacyPolicy}
          />
        </div>
      </div>
    </div>
  );
};

const PatientInformationItem: React.FC<ContentBlockItemProps> = ({ data }) => {
  const previewTitle = resolveInfoTitle(data.title);
  const previewDescription = resolveInfoDescription(data.description);
  const consentCopy = getConsentCopy('Ivy Rx');

  return (
    <Card className="space-y-5 p-4 text-left">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          {previewTitle}
        </h2>
        <p className="text-sm text-gray-600">{previewDescription}</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="text-sm font-normal text-gray-900">
            First Name
          </Label>
          <Input
            disabled
            placeholder="First name"
            className="h-14 rounded-2xl border-gray-300 bg-white shadow-none"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-sm font-normal text-gray-900">Last Name</Label>
          <Input
            disabled
            placeholder="Last name"
            className="h-14 rounded-2xl border-gray-300 bg-white shadow-none"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-normal text-gray-900">
            Email Address
          </Label>
          <Input
            disabled
            placeholder="Email address"
            className="h-14 rounded-2xl border-gray-300 bg-white shadow-none"
          />
          <div className="flex items-start gap-3 pt-1">
            <div className="mt-0.5 h-5 w-5 rounded-md border border-gray-300 bg-white" />
            <p className="text-sm leading-5 text-gray-900">{`${consentCopy.promotionalEmail}†`}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-normal text-gray-900">Phone</Label>
          <Input
            disabled
            placeholder="Phone"
            className="h-14 rounded-2xl border-gray-300 bg-white shadow-none"
          />
          <div className="space-y-3 pt-1">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 h-5 w-5 rounded-md border border-gray-300 bg-white" />
              <p className="text-sm leading-5 text-gray-900">{`${consentCopy.accountText}*`}</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 h-5 w-5 rounded-md border border-gray-300 bg-white" />
              <p className="text-sm leading-5 text-gray-900">{`${consentCopy.marketingText}**`}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 text-xs leading-5 text-gray-500">
        <p>
          {consentCopy.legal}
          <span className="underline">terms of service</span> and{' '}
          <span className="underline">privacy policy</span>.
        </p>
        <ConsentFootnotes copy={consentCopy} />
      </div>
    </Card>
  );
};

const PatientInformationPreview: React.FC = () => (
  <div className="w-full flex items-center justify-center py-1">
    <div className="w-4/5 rounded-xl border bg-muted/30 p-3 text-left text-xs text-muted-foreground">
      Updated Contact Info Form
    </div>
  </div>
);

// ============================================================================
// CUSTOM HOOKS
// ============================================================================

const useResendCooldown = () => {
  const [countdown, setCountdown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [cooldownEndTime, setCooldownEndTime] = useState<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (countdown <= 0) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [countdown > 0]);

  useEffect(() => {
    if (!cooldownEndTime) return;

    const checkCooldown = setInterval(() => {
      if (Date.now() >= cooldownEndTime) {
        setCooldownEndTime(null);
        setAttempts(0);
      }
    }, 1000);

    return () => clearInterval(checkCooldown);
  }, [cooldownEndTime]);

  const startCountdown = useCallback(() => {
    setCountdown(RESEND_COOLDOWN_SECONDS);
  }, []);

  const incrementAttempts = useCallback(() => {
    setAttempts((prev) => {
      const newCount = prev + 1;
      if (newCount >= MAX_RESEND_ATTEMPTS) {
        setCooldownEndTime(Date.now() + COOLDOWN_DURATION_MS);
      }
      return newCount;
    });
  }, []);

  const isInCooldown = cooldownEndTime !== null && Date.now() < cooldownEndTime;
  const canResend = !isInCooldown && countdown === 0;
  const remainingCooldownMinutes = isInCooldown
    ? Math.ceil((cooldownEndTime - Date.now()) / 60000)
    : 0;

  return {
    countdown,
    attempts,
    isInCooldown,
    canResend,
    remainingCooldownMinutes,
    startCountdown,
    incrementAttempts,
  };
};

// ============================================================================
// RENDERER COMPONENT
// ============================================================================

const PatientInformationRenderer = forwardRef<
  HTMLDivElement,
  PatientInformationRendererProps
>(({ block, value, onChange, onBlur, theme }, ref) => {
  const themeConfig = theme ?? themes.default;
  const { goToNextBlock, customData, values } =
    useSurveyForm();
  const { runOperation } = useBlockOperation();

  // External data
  const enrollmentModule = customData?.enrollmentModule as
    | EnrollmentModule
    | undefined;
  const storageKey = enrollmentModule?.getPatientAuthStorageKey?.();

  const companyName = enrollmentModule?.merchant?.name || 'Ivy Rx';
  const consentCopy = getConsentCopy(companyName);

  // Block configuration
  const blockConfig = useMemo(
    () => ({
      authMethod: ((block as BlockData & { authMethod?: string }).authMethod ||
        'otp') as 'otp' | 'password',
      authField: ((block as BlockData & { authField?: string }).authField ||
        'email') as 'email' | 'phone',
      emailKey:
        (block as BlockData & { emailKey?: string }).emailKey ||
        'contactInformation.email',
      phoneKey:
        (block as BlockData & { phoneKey?: string }).phoneKey ||
        'contactInformation.phone',
      termsUrl:
        (block as BlockData & { termsOfServiceUrl?: string })
          .termsOfServiceUrl || DEFAULT_URLS.termsOfService,
      privacyUrl:
        (block as BlockData & { privacyPolicyUrl?: string }).privacyPolicyUrl ||
        DEFAULT_URLS.privacyPolicy,
      telehealthUrl:
        (block as BlockData & { consentToTelehealthUrl?: string }).consentToTelehealthUrl ||
        DEFAULT_URLS.consentToTelehealth,
    }),
    [block],
  );

  const patientAuthConfig = useMemo<EnrollmentModuleTypes.PatientAuthConfig>(
    () => ({
      authMethod: blockConfig.authMethod,
      authField: blockConfig.authField,
      requireFirstName: true,
      requireLastName: true,
      requireMiddleName: false,
      requireGender:
        (block as BlockData & { requireGender?: boolean }).requireGender ??
        false,
      requireGenderBiological:
        (block as BlockData & { requireGenderBiological?: boolean })
          .requireGenderBiological ?? false,
      requireDateOfBirth:
        (block as BlockData & { requireDateOfBirth?: boolean })
          .requireDateOfBirth ?? false,
      requireHeight:
        (block as BlockData & { requireHeight?: boolean }).requireHeight ??
        false,
      requireWeight:
        (block as BlockData & { requireWeight?: boolean }).requireWeight ??
        false,
      collectAlternateContact: false,
      alternateContactRequired: false,
    }),
    [block, blockConfig.authMethod, blockConfig.authField],
  );

  // State
  const [currentStep, setCurrentStep] = useState<AuthStep>('info');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [privacyAgreed] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isAlreadyLoggedIn, setIsAlreadyLoggedIn] = useState(false);
  const [loggedInPatient, setLoggedInPatient] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [consentPreferences, setConsentPreferences] =
    // The opt-ins start checked; the patient can uncheck any of them. The terms are agreed by continuing.
    useState<ConsentPreferences>({
      promotionalEmailOptIn: true,
      accountTextOptIn: true,
      marketingTextOptIn: true,
    });

  const [formData, setFormData] =
    useState<EnrollmentModuleTypes.PatientAuthFormData>(
      () =>
        enrollmentModule?.createEmptyPatientAuthFormData?.() ??
        createEmptyFormData(),
    );

  const [touchedFields, setTouchedFields] = useState<TouchedFields>({
    firstName: false,
    lastName: false,
    email: false,
    phone: false,
    privacyAgreed: false,
  });

  // The date of birth: this block's own field first, then the signed-in record, then the onboarding answer
  // still queued for the patient record, then a `dob` answer in this form.
  const pendingDateOfBirth = enrollmentModule
    ?.getPendingUpdates?.(storageKey)
    ?.updates?.filter((update) => update.fieldName === 'dateOfBirth')
    .pop()?.value;
  const knownDateOfBirth =
    formData.dateOfBirth ||
    enrollmentModule?.getStoredPatientAuth?.(storageKey)?.patient?.dateOfBirth ||
    pendingDateOfBirth ||
    (values as Record<string, unknown> | undefined)?.dob;
  const knownAge = ageFromDateOfBirth(knownDateOfBirth);
  const isUnder18 = knownAge !== null && knownAge < 18;
  const sentPreferences = withSmsAgeGate(consentPreferences, isUnder18);

  const resendState = useResendCooldown();
  const hasCheckedToken = useRef(false);

  // Sync initial value
  useEffect(() => {
    if (value) {
      setFormData((prev) => ({
        ...prev,
        ...value,
        email: value.email || prev.email,
        phone: value.phone || prev.phone,
      }));
      setConsentPreferences({
        promotionalEmailOptIn: value.promotionalEmailOptIn ?? true,
        accountTextOptIn: value.accountTextOptIn ?? true,
        marketingTextOptIn: value.marketingTextOptIn ?? true,
      });

      // Returning via Back btn: value only populated by submitFinalData after auth,
      // so restore "already logged in" UI immediately instead of flashing empty form.
      if (value.firstName && value.lastName && value.email) {
        setIsAlreadyLoggedIn(true);
        setLoggedInPatient({
          firstName: value.firstName,
          lastName: value.lastName,
          email: value.email,
        });
      }
    }
  }, []);

  // Check existing auth on mount
  useEffect(() => {
    if (hasCheckedToken.current || !enrollmentModule) return;
    hasCheckedToken.current = true;

    const checkExistingAuth = async () => {
      await runOperation('check-auth', async (signal) => {
        setLoading(true);
        try {
          const result = await enrollmentModule.validatePatientToken(
            patientAuthConfig,
            storageKey,
          );

          if (signal.aborted) return;

          if (result.success && result.patient && result.token) {
            const emailFromValues =
              (getNestedValue(
                values as Record<string, unknown>,
                blockConfig.emailKey,
              ) as string) || '';
            const phoneFromValues =
              (getNestedValue(
                values as Record<string, unknown>,
                blockConfig.phoneKey,
              ) as string) || '';

            const patientData = {
              email: result.patient.email || emailFromValues || formData.email,
              phone: result.patient.phone
                ? enrollmentModule.formatPhoneNumber(result.patient.phone)
                : phoneFromValues || formData.phone,
              firstName: result.patient.firstName || formData.firstName,
              lastName: result.patient.lastName || formData.lastName,
              middleName: result.patient.middleName || formData.middleName,
              gender: result.patient.gender || formData.gender,
              genderBiological:
                result.patient.genderBiological || formData.genderBiological,
              dateOfBirth: result.patient.dateOfBirth || formData.dateOfBirth,
              height: result.patient.height?.toString() || formData.height,
              weight: result.patient.weight?.toString() || formData.weight,
            };

            setFormData((prev) => ({ ...prev, ...patientData }));

            // Check if we have missing fields that need to be collected
            if (result.missingFields?.length) {
              setMissingFields(result.missingFields);
              setCurrentStep('collect');
            } else {
              // No missing fields - user is fully authenticated
              // Show "already logged in" UI
              setIsAlreadyLoggedIn(true);
              setLoggedInPatient(result.patient as Record<string, unknown>);

              // Build auth results and update value
              const authResults = enrollmentModule.buildPatientAuthResults(
                result.patient,
                result.token,
              );
              const finalResult = {
                ...authResults,
                ...patientData,
                privacyAgreed: true,
                canGoNext: true,
              };
              onChange?.(finalResult as PatientFormValue);
            }
          }
        } finally {
          setLoading(false);
        }
      });
    };

    checkExistingAuth();
  }, [enrollmentModule, patientAuthConfig, storageKey]);

  // Form handlers
  const handleFieldChange = useCallback(
    (field: string, fieldValue: unknown) => {
      setFormData((prev) => ({ ...prev, [field]: fieldValue }));
    },
    [],
  );

  // In a form whose errors wait for the patient to move on (its theme marks them with ivy-field-error), leaving
  // an empty field doesn't flag it; leaving one with an answer does, so an invalid email or phone shows its message
  // straight away. Continue marks every field, and each message then clears as its answer is fixed.
  const errorsWaitForContinue = String(themeConfig.field?.error ?? '').includes('ivy-field-error');
  const formDataRef = useRef(formData);
  formDataRef.current = formData;
  const handleBlur = useCallback(
    (field: keyof TouchedFields) => {
      const typed = String((formDataRef.current as unknown as Record<string, unknown>)[field] ?? '').trim() !== '';
      if (!errorsWaitForContinue || typed) setTouchedFields((prev) => ({ ...prev, [field]: true }));
      onBlur?.();
    },
    [onBlur, errorsWaitForContinue],
  );

  const markAllTouched = useCallback(() => {
    setTouchedFields({
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      privacyAgreed: true,
    });
  }, []);

  // Submit final data
  const submitFinalData = useCallback(
    (patient: unknown, token: string) => {
      const authResults = enrollmentModule?.buildPatientAuthResults(
        patient,
        token,
      );
      const finalResult = {
        ...authResults,
        ...formData,
        privacyAgreed,
        ...sentPreferences,
        ...toMarketingConsents(sentPreferences),
      };
      onChange?.(finalResult as PatientFormValue);
      goToNextBlock({ [block?.fieldName as string]: finalResult });
    },
    [
      enrollmentModule,
      formData,
      privacyAgreed,
      sentPreferences,
      onChange,
      goToNextBlock,
      block?.fieldName,
    ],
  );

  // Handler for continuing from "already logged in" state
  const handleContinueFromLoggedIn = useCallback(() => {
    const autoSkipKey = `${block.fieldName}_${storageKey}`;
    autoSkippedBlocks.add(autoSkipKey);
    goToNextBlock({ [block.fieldName as string]: value });
  }, [block.fieldName, storageKey, goToNextBlock, value]);

  // OTP handlers
  const handleSendOtp = useCallback(
    async (options: { isResend?: boolean; data?: typeof formData } = {}) => {
      const { isResend = false, data } = options;

      if (!enrollmentModule) {
        setErrorMessage('Enrollment module not initialized');
        return;
      }

      if (resendState.isInCooldown) {
        setErrorMessage(
          `To keep your account safe, please wait ${resendState.remainingCooldownMinutes} minute${resendState.remainingCooldownMinutes !== 1 ? 's' : ''} before submitting your verification code, or call (866) 464-8979 for help (Mon–Fri 9am–9pm ET, Sat–Sun 10am–7pm ET).`,
        );
        return;
      }

      await runOperation('send-otp', async (signal) => {
        setLoading(true);
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
          const payload = data || formData;
          const result = await enrollmentModule.sendPatientOtp(
            payload,
            patientAuthConfig,
            storageKey,
          );

          if (signal.aborted) return;

          if (result.success) {
            resendState.startCountdown();

            if (isResend) {
              resendState.incrementAttempts();
              setSuccessMessage(
                "Code resent! Check your spam folder if you don't see it.",
              );
              setTimeout(() => setSuccessMessage(null), 5000);
            }

            if (result.isFirstTimeUser && result.token && result.patient) {
              const updateResult = await enrollmentModule.updatePatientProfile(
                payload,
                ['firstName', 'lastName', 'phone', 'email'],
                patientAuthConfig,
                storageKey,
              );

              if (signal.aborted) return;

              if (
                updateResult.success &&
                updateResult.patient &&
                updateResult.token
              ) {
                submitFinalData(updateResult.patient, updateResult.token);
              } else {
                setErrorMessage(
                  'Oops! Please save your updated profile again.',
                );
              }
            } else {
              setCurrentStep('otp');
            }
          } else {
            setErrorMessage("We're experiencing a temporary delay. Please try again in a minute, or call (866) 464-8979 for help (Mon–Fri 9am–9pm ET, Sat–Sun 10am–7pm ET).");
          }
        } finally {
          setLoading(false);
        }
      });
    },
    [
      enrollmentModule,
      formData,
      patientAuthConfig,
      storageKey,
      resendState,
      runOperation,
      submitFinalData,
    ],
  );

  const detailsComplete =
    !!formData.firstName &&
    !!formData.lastName &&
    !!formData.email &&
    !!formData.phone &&
    privacyAgreed &&
    validateEmail(formData.email) &&
    validatePhone(formData.phone);

  const handleContinue = useCallback(async () => {
    markAllTouched();

    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.phone ||
      !privacyAgreed
    ) {
      const missing = !formData.firstName
        ? 'your first name'
        : !formData.lastName
          ? 'your last name'
          : !formData.email
            ? 'your email address'
            : !formData.phone
              ? 'your phone number'
              : '';
      setErrorMessage(missing ? `Oops! Please enter ${missing}.` : 'Almost there! Please accept the agreement to continue.');
      return;
    }
    if (!validateEmail(formData.email)) {
      setErrorMessage('Oops! Please fix your email address.');
      return;
    }
    if (!validatePhone(formData.phone)) {
      setErrorMessage('Oops! Please fix your phone number.');
      return;
    }

    if (!enrollmentModule) {
      const finalData = {
        ...formData,
        privacyAgreed,
        ...sentPreferences,
        ...toMarketingConsents(sentPreferences),
      };
      goToNextBlock({ [block.fieldName as string]: finalData });
      return;
    }

    handleSendOtp({ data: formData });
  }, [
    formData,
    privacyAgreed,
    sentPreferences,
    enrollmentModule,
    markAllTouched,
    handleSendOtp,
    goToNextBlock,
    block.fieldName,
  ]);

  const handleVerifyOtp = useCallback(async () => {
    if (!enrollmentModule) return;

    if ((formData.otp?.length || 0) < OTP_LENGTH) {
      setErrorMessage('Oops! Please fix the 6-digit verification code.');
      return;
    }

    await runOperation('verify-otp', async (signal) => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const result = await enrollmentModule.validatePatientAuth(
          formData,
          patientAuthConfig,
          storageKey,
        );

        if (signal.aborted) return;

        if (result.success && result.patient) {
          if (result.missingFields?.length) {
            const emailFromValues =
              (getNestedValue(
                values as Record<string, unknown>,
                blockConfig.emailKey,
              ) as string) || '';
            const phoneFromValues =
              (getNestedValue(
                values as Record<string, unknown>,
                blockConfig.phoneKey,
              ) as string) || '';

            setMissingFields(result.missingFields);
            setFormData((prev) => ({
              ...prev,
              email: result.patient?.email || emailFromValues || prev.email,
              phone: result.patient?.phone
                ? enrollmentModule.formatPhoneNumber(result.patient.phone)
                : phoneFromValues || prev.phone,
              firstName: result.patient?.firstName || prev.firstName,
              lastName: result.patient?.lastName || prev.lastName,
              middleName: result.patient?.middleName || prev.middleName,
              gender: result.patient?.gender || prev.gender,
              genderBiological:
                result.patient?.genderBiological || prev.genderBiological,
              dateOfBirth: result.patient?.dateOfBirth || prev.dateOfBirth,
              height: result.patient?.height?.toString() || prev.height,
              weight: result.patient?.weight?.toString() || prev.weight,
            }));
            setCurrentStep('collect');
          } else if (result.token) {
            submitFinalData(result.patient, result.token);
          } else {
            setErrorMessage('Authentication failed: No token received');
          }
        } else {
          setErrorMessage('Oops! Please fix the entered verification code.');
        }
      } finally {
        setLoading(false);
      }
    });
  }, [
    enrollmentModule,
    formData,
    patientAuthConfig,
    storageKey,
    runOperation,
    submitFinalData,
    values,
    blockConfig,
  ]);

  const handleCollectSubmit = useCallback(async () => {
    if (!enrollmentModule) {
      setErrorMessage('Enrollment module not initialized');
      return;
    }

    const validationRules: [string, string | undefined, string][] = [
      ['firstName', formData.firstName?.trim(), 'First Name is required'],
      ['lastName', formData.lastName?.trim(), 'Last Name is required'],
      ['gender', formData.gender, 'Gender is required'],
      ['dateOfBirth', formData.dateOfBirth, 'Date of Birth is required'],
    ];

    for (const [field, value, message] of validationRules) {
      if (missingFields.includes(field) && !value) {
        setErrorMessage(message);
        return;
      }
    }

    await runOperation('update-profile', async (signal) => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const result = await enrollmentModule.updatePatientProfile(
          formData,
          missingFields,
          patientAuthConfig,
          storageKey,
        );

        if (signal.aborted) return;

        if (result.success && result.patient && result.token) {
          submitFinalData(result.patient, result.token);
        } else {
          setErrorMessage('Oops! Please save your updated profile again.');
        }
      } finally {
        setLoading(false);
      }
    });
  }, [
    enrollmentModule,
    formData,
    missingFields,
    patientAuthConfig,
    storageKey,
    runOperation,
    submitFinalData,
  ]);

  // Get validation errors for fields
  const getFieldError = useCallback(
    (
      field: 'firstName' | 'lastName' | 'email' | 'phone',
    ): string | undefined => {
      const val = formData[field];
      if (!val)
        return {
          firstName: 'Oops! Please enter your first name.',
          lastName: 'Oops! Please enter your last name.',
          email: 'Oops! Please enter your email address.',
          phone: 'Oops! Please enter your phone number.',
        }[field];
      if (field === 'email' && !validateEmail(val))
        return 'Oops! Please fix your email address.';
      if (field === 'phone' && !validatePhone(val))
        return 'Oops! Please fix your phone number.';
      return undefined;
    },
    [formData],
  );

  // Render step content
  const renderInfoStep = () => (
    <div className="space-y-5">
      <FormField
        id={`${block.fieldName}-firstName`}
        label="First Name"
        value={formData.firstName || ''}
        onChange={(v) => handleFieldChange('firstName', v)}
        onBlur={() => handleBlur('firstName')}
        disabled={loading}
        error={getFieldError('firstName')}
        touched={touchedFields.firstName}
        themeConfig={themeConfig}
      />
      <FormField
        id={`${block.fieldName}-lastName`}
        label="Last Name"
        value={formData.lastName || ''}
        onChange={(v) => handleFieldChange('lastName', v)}
        onBlur={() => handleBlur('lastName')}
        disabled={loading}
        error={getFieldError('lastName')}
        touched={touchedFields.lastName}
        themeConfig={themeConfig}
      />

      <div className="space-y-2">
        <FormField
          id={`${block.fieldName}-email`}
          label="Email Address"
          value={formData.email || ''}
          onChange={(v) => handleFieldChange('email', v)}
          onBlur={() => handleBlur('email')}
          disabled={loading}
          error={getFieldError('email')}
          touched={touchedFields.email}
          themeConfig={themeConfig}
          type="email"
        />
        <div className="flex items-start gap-3 pt-1">
          <ConsentCheckbox
            id={`${block.fieldName}-promotional-email`}
            checked={consentPreferences.promotionalEmailOptIn}
            onCheckedChange={(checked) =>
              setConsentPreferences((prev) => ({
                ...prev,
                promotionalEmailOptIn: !!checked,
              }))
            }
            disabled={loading}
            themeConfig={themeConfig}
            className="mt-0.5"
          />
          <label
            htmlFor={`${block.fieldName}-promotional-email`}
            className="cursor-pointer text-base leading-5 text-[#1c1c1c]"
          >
            {consentCopy.promotionalEmail}
            <sup className="ml-0.5 text-[0.7em]">†</sup>
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <FormField
          id={`${block.fieldName}-phone`}
          label="Phone"
          value={formData.phone || ''}
          onChange={(v) => handleFieldChange('phone', formatPhoneNumber(v))}
          onBlur={() => handleBlur('phone')}
          disabled={loading}
          error={getFieldError('phone')}
          touched={touchedFields.phone}
          themeConfig={themeConfig}
          type="tel"
        />
        {isUnder18 ? (
          <p className="pt-1 text-base leading-5 text-[#1c1c1c]" role="status">
            {consentCopy.smsUnder18}
          </p>
        ) : (
        <div className="space-y-3 pt-1">
          <div className="flex items-start gap-3">
            <ConsentCheckbox
              id={`${block.fieldName}-account-text`}
              checked={consentPreferences.accountTextOptIn}
              onCheckedChange={(checked) =>
                setConsentPreferences((prev) => ({
                  ...prev,
                  accountTextOptIn: !!checked,
                }))
              }
              disabled={loading}
              themeConfig={themeConfig}
              className="mt-0.5"
            />
            <label
              htmlFor={`${block.fieldName}-account-text`}
              className="cursor-pointer text-base leading-5 text-[#1c1c1c]"
            >
              {consentCopy.accountText}
              <sup className="ml-0.5 text-[0.7em]">*</sup>
            </label>
          </div>

          <div className="flex items-start gap-3">
            <ConsentCheckbox
              id={`${block.fieldName}-marketing-text`}
              checked={consentPreferences.marketingTextOptIn}
              onCheckedChange={(checked) =>
                setConsentPreferences((prev) => ({
                  ...prev,
                  marketingTextOptIn: !!checked,
                }))
              }
              disabled={loading}
              themeConfig={themeConfig}
              className="mt-0.5"
            />
            <label
              htmlFor={`${block.fieldName}-marketing-text`}
              className="cursor-pointer text-base leading-5 text-[#1c1c1c]"
            >
              {consentCopy.marketingText}
              <sup className="ml-0.5 text-[0.7em]">**</sup>
            </label>
          </div>
        </div>
        )}
      </div>

      {/* Next floats at the bottom of the screen at every width, as the layout's Next does on phones, with nothing
          behind it so the page stays visible around the button. The wrapper lets taps through; the button takes them.
          Its width follows the layout's Next: the screen less 24px a side on phones, 48px a side and at most 800px
          from 640px up. The layout's footer leaves room below the block, so its last line scrolls clear of the button.
          The step's space-y margin would lift a fixed box off the bottom, so the block margins are zero. */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 mx-auto px-6"
        style={{
          maxWidth: 896,
          marginTop: 0,
          marginBottom: 0,
          paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
          pointerEvents: 'none',
        }}
      >
        <div className="sm:px-6" style={{ pointerEvents: 'auto' }}>
          <PrimaryButton
            onClick={handleContinue}
            disabled={loading}
            loading={loading}
            muted={!detailsComplete}
            className={cn(
              'min-h-[52px] w-full rounded-full px-8 py-4 text-lg font-semibold',
            )}
            themeConfig={themeConfig}
          >
            Next
          </PrimaryButton>
        </div>
      </div>

      <div className="space-y-3 pt-6 text-sm leading-5 text-[#868686]">
        <p>
          {consentCopy.legal}
          <a
            href={blockConfig.termsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: themeConfig.colors.text }}
          >
            terms of service
          </a>{' '}
          and{' '}
          <a
            href={blockConfig.privacyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: themeConfig.colors.text }}
          >
            privacy policy
          </a>
          .
        </p>
        <ConsentFootnotes
          copy={consentCopy}
          links={blockConfig}
          linkColor={themeConfig.colors.text}
          hideSms={isUnder18}
        />
      </div>
    </div>
  );

  const renderOtpStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div
        className="flex flex-col gap-6 items-center justify-center p-4 sm:p-8 border rounded-2xl bg-white"
        style={{ borderColor: themeConfig.colors.border }}
      >
        <h3 className="text-lg text-center font-normal">
          We sent you a verification code to your {blockConfig.authField}.
        </h3>

        <div className="flex flex-col gap-4">
          <OTPInput
            value={formData.otp || ''}
            onChange={(val) => setFormData((prev) => ({ ...prev, otp: val }))}
            maxLength={OTP_LENGTH}
            className="my-4"
            themeConfig={themeConfig}
          />
          <div className="text-center text-base text-muted-foreground space-y-1">
            {successMessage && (
              <p className="text-green-600 font-medium animate-in fade-in slide-in-from-bottom-2">
                {successMessage}
              </p>
            )}
            {resendState.isInCooldown ? (
              <p className="text-red-500 font-medium">
                To keep your account safe, please wait 
                {resendState.remainingCooldownMinutes} minute
                {resendState.remainingCooldownMinutes !== 1 ? 's' : ''} before submitting your verification code, or
                call (866) 464-8979 for help (Mon–Fri 9am–9pm ET, Sat–Sun 10am–7pm ET).
              </p>
            ) : resendState.countdown > 0 ? (
              <p>
                Didn't receive a code? Resend code in{' '}
                <span className="font-medium">{resendState.countdown}s</span>
              </p>
            ) : (
              <p>
                Didn't receive a code?{' '}
                <button
                  type="button"
                  onClick={() => handleSendOtp({ isResend: true })}
                  className="hover:underline font-medium focus:outline-none transition-colors"
                  style={{ color: themeConfig.colors.text }}
                  disabled={loading || !resendState.canResend}
                >
                  Resend
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="relative items-center flex gap-4">
        <SecondaryButton
          onClick={() => setCurrentStep('info')}
          disabled={loading}
          className="w-1/3"
          borderColor={themeConfig.colors.border}
        >
          Back
        </SecondaryButton>
        <PrimaryButton
          onClick={handleVerifyOtp}
          disabled={loading || (formData.otp?.length || 0) < 4}
          loading={loading}
          className="flex-1"
          themeConfig={themeConfig}
        >
          Verify
        </PrimaryButton>
      </div>
    </div>
  );

  const renderCollectStep = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold">Just a few more details</h3>
        <p className="text-base text-muted-foreground">
          Please complete your profile to continue.
        </p>
      </div>

      <div className="space-y-4">
        {(missingFields.includes('firstName') ||
          missingFields.includes('lastName')) && (
          <div className="grid grid-cols-2 gap-4">
            {missingFields.includes('firstName') && (
              <FormField
                id="collect-firstName"
                label="First Name"
                value={formData.firstName || ''}
                onChange={(v) => handleFieldChange('firstName', v)}
                onBlur={() => {}}
                themeConfig={themeConfig}
                placeholder="First Name"
              />
            )}
            {missingFields.includes('lastName') && (
              <FormField
                id="collect-lastName"
                label="Last Name"
                value={formData.lastName || ''}
                onChange={(v) => handleFieldChange('lastName', v)}
                onBlur={() => {}}
                themeConfig={themeConfig}
                placeholder="Last Name"
              />
            )}
          </div>
        )}

        {missingFields.includes('gender') && (
          <div className="space-y-2">
            <label className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6')}>
              Gender
            </label>
            <RadioGroup
              value={formData.gender || ''}
              onValueChange={(val) => handleFieldChange('gender', val)}
              className="flex gap-4"
            >
              {['male', 'female'].map((gender) => (
                <div key={gender} className="flex items-center space-x-2">
                  <RadioGroupItem value={gender} id={`g-${gender}`} />
                  <label
                    htmlFor={`g-${gender}`}
                    className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6')}
                  >
                    {gender.charAt(0).toUpperCase() + gender.slice(1)}
                  </label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {missingFields.includes('dateOfBirth') && (
          <div className="space-y-2">
            <label className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6')}>
              Date of Birth
            </label>
            <Input
              type="date"
              value={formData.dateOfBirth || ''}
              onChange={(e) => handleFieldChange('dateOfBirth', e.target.value)}
              className={themeConfig.field.input}
            />
          </div>
        )}

        {(missingFields.includes('height') ||
          missingFields.includes('weight')) && (
          <div className="grid grid-cols-2 gap-4">
            {missingFields.includes('height') && (
              <div className="space-y-2">
                <label className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6')}>
                  Height (inches)
                </label>
                <Input
                  type="number"
                  placeholder="Height"
                  value={formData.height || ''}
                  onChange={(e) => handleFieldChange('height', e.target.value)}
                  className={themeConfig.field.input}
                />
              </div>
            )}
            {missingFields.includes('weight') && (
              <div className="space-y-2">
                <label className={cn(themeConfig.field.label, 'mb-0', 'text-base leading-6')}>
                  Weight (lbs)
                </label>
                <Input
                  type="number"
                  placeholder="Weight"
                  value={formData.weight || ''}
                  onChange={(e) => handleFieldChange('weight', e.target.value)}
                  className={themeConfig.field.input}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <PrimaryButton
        onClick={handleCollectSubmit}
        disabled={loading}
        loading={loading}
        themeConfig={themeConfig}
      >
        Complete Profile
      </PrimaryButton>
    </div>
  );

  // Show "already logged in" UI when authenticated
  if (isAlreadyLoggedIn && loggedInPatient) {
    return (
      <AlreadyLoggedIn
        patient={
          loggedInPatient as {
            firstName?: string;
            first_name?: string;
            lastName?: string;
            last_name?: string;
            email?: string;
          }
        }
        themeConfig={themeConfig}
        onContinue={handleContinueFromLoggedIn}
        loading={loading}
      />
    );
  }

  return (
    <div
      className={cn(
        'w-full min-w-0 mx-auto flex flex-col items-center justify-center',
        // The contact form takes the page's own padding and width, as the questions before it do.
        currentStep !== 'info' && 'max-w-xl p-4',
      )}
      ref={ref}
    >
      <div
        className={cn(
          'mb-6 sm:mb-8 flex flex-col justify-center gap-2',
          currentStep === 'info'
            ? 'w-full items-start text-left'
            : 'items-center text-center',
        )}
      >
        {currentStep === 'otp' ? (
          <>
            <h2 className={cn(themeConfig.title, 'mb-6 sm:mb-8')}>
              Welcome back,{' '}
              <span style={{ color: themeConfig.colors.primary }}>
                {formData.firstName}.
              </span>
            </h2>
            <h3 className={themeConfig.title}>
              Progress looks good on you. Let's keep it going.
            </h3>
            <p className="text-center mx-auto">
              At {companyName}, care is doctor-guided, progress is measurable,
              and support is part of the experience.
            </p>
          </>
        ) : (
          <>
            {/* The same fonts as the questions before it: the question's label and help text. */}
            <h2 className={cn(themeConfig.field.label, 'mb-0 text-left')}>
              {resolveInfoTitle(block.title)}
            </h2>
            <p className={cn(themeConfig.field.description, 'mt-0 text-left')}>
              {resolveInfoDescription(block.description)}
            </p>
          </>
        )}
      </div>

      <div className="flex w-full flex-col gap-4">
        <ErrorMessage message={errorMessage} />
        {currentStep === 'info' && renderInfoStep()}
        {currentStep === 'otp' && renderOtpStep()}
        {currentStep === 'collect' && renderCollectStep()}
      </div>
    </div>
  );
});

PatientInformationRenderer.displayName = 'PatientInformationRenderer';

// ============================================================================
// BLOCK DEFINITION EXPORT
// ============================================================================

export const PatientInformationBlock: BlockDefinition = {
  type: 'patientInformation',
  name: 'Patient Information',
  description:
    'A patient contact form with stacked fields, consent preferences, and authentication.',
  icon: <Mail className="w-6 h-6" />,
  defaultData: {
    type: 'patientInformation',
    fieldName: 'patientInformation',
    title: DEFAULT_INFO_TITLE,
    description: DEFAULT_INFO_DESCRIPTION,
    termsOfServiceUrl: DEFAULT_URLS.termsOfService,
    privacyPolicyUrl: DEFAULT_URLS.privacyPolicy,
    showContinueButton: false,
  },
  renderItem: (props) => <PatientInformationItem {...props} />,
  renderFormFields: (props) => <PatientInformationForm {...props} />,
  renderPreview: () => <PatientInformationPreview />,
  renderBlock: (props: BlockRendererProps) => (
    <PatientInformationRenderer
      {...(props as PatientInformationRendererProps)}
    />
  ),
  validate: (data: BlockData) => {
    if (!data.fieldName) return 'Field name is required';
    return null;
  },
  validateValue: (value: unknown, _data: BlockData) => {
    if (!value || typeof value !== 'object') {
      return {
        firstName: 'First name is required',
        lastName: 'Last name is required',
        email: 'Email is required',
        phone: 'Phone number is required',
        privacyAgreed: 'Privacy agreement is required',
      } as unknown as string;
    }

    const formData = value as PatientFormValue;
    const errors: Partial<Record<keyof PatientFormValue, string>> = {};

    if (!formData.firstName) errors.firstName = 'First name is required';
    if (!formData.lastName) errors.lastName = 'Last name is required';
    if (!formData.email) errors.email = 'Email is required';
    else if (!validateEmail(formData.email))
      errors.email = 'Please enter a valid email address';
    if (!formData.phone) errors.phone = 'Phone number is required';
    else if (!validatePhone(formData.phone))
      errors.phone = 'Please enter a valid 10-digit phone number';
    if (!formData.privacyAgreed)
      errors.privacyAgreed = 'Privacy agreement is required';

    return (Object.keys(errors).length ? errors : null) as unknown as string;
  },
  outputSchema: {
    type: 'object',
    properties: {
      firstName: { type: 'string', description: "Patient's first name" },
      lastName: { type: 'string', description: "Patient's last name" },
      email: { type: 'string', description: "Patient's email address" },
      phone: { type: 'string', description: "Patient's phone number" },
    },
  },
};