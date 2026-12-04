/* eslint-disable @typescript-eslint/no-explicit-any */

import type { BlockData, BlockDefinition, BlockRendererProps, ContentBlockItemProps } from '@/packages/survey-form-package/src/types';
import { AlertCircle, ArrowRight, Check, ChevronDown, ChevronRight, CircleDollarSign, CreditCard, FlaskConical, HeartHandshake, Laptop, Loader2, Lock, Phone, Pill, Plus, Tag, Truck, X, Zap } from 'lucide-react';
import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSurveyForm } from '@/packages/survey-form-package/src/context/SurveyFormContext';
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import { themes } from '@/packages/survey-form-package/src/themes';

// The checkout's payment result is stored under this field name unless the form sets another.
const CHECKOUT_FIELD_NAME = 'singlePageCheckout';

// ============================================================================
// Builder copy
// ============================================================================

const BENEFIT_ICONS = {
  price: CircleDollarSign,
  physician: Laptop,
  lab: FlaskConical,
  delivery: Zap,
  shipping: Truck,
  care: HeartHandshake,
  check: Check,
} as const;

type BenefitIcon = keyof typeof BENEFIT_ICONS;

interface Benefit {
  icon: BenefitIcon;
  title: string;
  description: string;
}

const DEFAULT_BENEFITS: Benefit[] = [
  {
    icon: 'price',
    title: 'Same price, every dose',
    description: '(no surprises, no insurance needed)',
  },
  {
    icon: 'physician',
    title: 'Same-day physician review',
    description: '(approval emailed)',
  },
  {
    icon: 'lab',
    title: 'Labwork not required',
    description: '(faster access to medication)',
  },
  {
    icon: 'delivery',
    title: 'Fast delivery to you',
    description: '(discreet packaging)',
  },
  {
    icon: 'care',
    title: 'Compassionate care',
    description: '(live support, free mobile app)',
  },
];

const COPY_DEFAULTS = {
  headerTitle: "{firstName}'s {planName} Plan",
  headerTitleFallback: 'Your {planName} Plan',
  summaryToggleLabel: 'View My Order Summary',

  personalizeTitle: 'Personalize your plan',
  personalizeSubtitle: "Please review your plan's details.",

  medicationTitle: 'Confirm your medication',
  medicationTypeLabel: 'Type',
  medicationDoseLabel: 'Dose',
  medicationTakeLabel: 'Take',
  medicationOptionsLabel: 'Optional personalizations:',
  seeOtherOptionsLabel: 'See other options',
  changeDoseLabel: 'Change dose',
  drugDrawerTitle: 'Choose a different medication',
  doseDrawerTitle: 'Choose your dose',
  selectedLabel: 'Selected',
  standardDoseLabel: 'Starting dose',
  cycleSingleTemplate: 'Cycle {from}',
  cycleRangeTemplate: 'Cycles {from}-{to}',
  cycleOpenTemplate: 'Cycle {from}+',
  preferredLoadingMessage:
    'Checking your responses for a preferred medication…',
  preferredAppliedTemplate:
    "Based on your responses, the preferred option is {drug}. We've selected it for you. You can change your selection below.",
  preferredKeptMessage:
    'Your responses suggest a medication preference. Review the options below; your current selection has been kept.',
  preferredNoneMessage: '',
  preferredUnavailableMessage: '',

  planTitle: 'Choose a delivery plan',
  planSubtitle:
    'Save even more with longer plans. Multi-month plan medication sent every three months.',
  recommendedLabel: 'Recommended',
  planNames: 'Quarterly=3-month',
  savingsTemplate: 'Save {amount} per month',
  perMonthSuffix: '/mo',
  perDeliverySuffix: '/delivery',
  billedMonthlyTemplate: '{amount} billed monthly',
  billedEveryTemplate: '{amount} billed every {months} months',
  billedEveryDaysTemplate: 'Every {days} days',
  prepaidOnceTemplate: '{amount} for {months} months',
  prepaidOnceDaysTemplate: '{amount} for {days} days',
  doseCountTemplate: '({doses} doses)',

  quoteLoadingMessage: 'Updating your plan price…',
  quoteRefreshLabel: 'Refresh price',
  quoteRequiredMessage: 'Your plan price needs a refresh before payment.',

  addOnsTitle: 'Optimize your results',
  addOnsSubtitle: 'Optional products',
  addOnSavingsTitle: 'Save $40 now.',
  addOnSavingsText: 'Avoid extra consultation and shipping fees later.',
  addOnQuantityLabel: 'Qty',
  addOnButtonLabel: 'Add to your order',
  addOnAddedLabel: 'Added to your order',
  addOnSkipLabel: 'No thank you',
  upsellBadge: 'One time special offer',
  upsellTitle: 'Optimize your results with {drug}',
  upsellProductName: '',
  upsellDeclineLabel: 'No, thanks',

  benefitsTitle: '{firstName}, your plan also includes:',
  benefitsTitleFallback: 'Your plan also includes:',
  checkoutJumpLabel: 'Checkout',

  checkoutTitle: 'Checkout',
  breadcrumbRoot: '',
  checkoutSubtitle: 'Add your payment details to complete your order.',
  shippingTitle: 'My Shipping Information',
  savedAddressesLabel: 'Saved addresses',
  newAddressLabel: 'Use a new address',
  savedAddressesLoadingText: 'Loading saved addresses…',
  streetLabel: 'Street Address',
  streetPlaceholder: 'Street',
  address2Label: 'Address 2',
  address2Placeholder: 'Apt, floor',
  cityLabel: 'City',
  cityPlaceholder: 'City',
  stateLabel: 'State',
  statePlaceholder: 'Select',
  zipLabel: 'Zip code',
  zipPlaceholder: '85006',
  paymentTitle: 'Select your payment method',
  paymentNote:
    "You won't be charged unless your prescription is approved by a clinician. A temporary pre-authorization (Pending) may appear on your account for the total amount, but no payment is taken if the reviewing clinician determines treatment isn't right for you. Pre-authorizations may take 3 days or less for your bank to release.",

  summaryPlanTemplate: 'Treatment Plan: {plan}',
  summaryAddOnLabel: 'Optional add-on',
  discountTitle: 'Discounts',
  discountPlaceholder: 'Discount code?',
  applyLabel: 'Apply',
  changeCouponLabel: 'Change',
  discountLineTemplate: 'Discount ({code})',
  shippingLineLabel: 'Free, expedited shipping',
  dueNowLabel: 'Due now:',
  totalIfPrescribedLabel: 'Total if prescribed:',
  couponUnavailableText: 'Discount codes are unavailable right now.',
  couponEmailRequiredText: 'Verify your email to use a discount code.',
  couponInvalidText: 'Oops! Please check the discount code (not valid).',

  cancelNote: 'You may cancel anytime, hassle free.',
  completeOrderLabel: 'Complete My Order',
  processingLabel: 'Processing…',
  paymentDisclaimer:
    'By making a purchase, you accept a Self Pay arrangement. Your subscription will automatically renew and your credit card will be charged the subscription fee. You can cancel or modify your plan at any time in your patient portal.',
  securityNote: '256-BIT TLS SECURITY',
  supportLabel: 'Order questions?',
  supportPhone: '(866) 464-8979',

  unavailableMessage: 'Checkout is not available for this form.',
  emptyPlanMessage: 'Oops! Please add a plan(s) for this treatment.',
  planRequiredMessage: 'Almost done! Please choose a delivery plan to continue.',
  verificationRequiredMessage:
    'Complete patient verification to enable secure payment.',
  incompleteDetailsMessage:
    'Complete your details and shipping address before payment.',
  zipStateMismatchMessage: 'Oops! Please fix the zip code.',
  invalidEmailMessage: 'Almost done! Please enter your email address to continue.',
  ineligibleStateMessage: "Unfortunately, {plan} can't be prescribed in {state}.",
  paymentLoadingMessage: "We're experiencing a temporary delay. Please try again in a moment.",
  selectionChangedMessage:
    'Your selection changed. Review the updated checkout before payment.',
  paymentConfirmedMessage: 'Payment details confirmed.',
  submitErrorMessage:
    "Your order hasn't gone through yet. Your payment details are saved.",
  retryLabel: 'Try again',
  submitPendingMessage:
    "We've received your order and are confirming it. You can follow it in your patient portal.",
  portalLinkLabel: 'Go to my patient portal',
  portalLinkUrl: 'https://my.ivyrx.com/patient/ivy/login',
  orderSuccessMessage: 'Payment successful. Taking you to your account…',
  paymentErrorHint: 'Check your card details or try another card.',
  orderSubmittedMessage: 'Your order has been submitted.',
  paymentRequiredMessage: 'Complete payment to finish your order.',

  firstNameLabel: 'First name',
  lastNameLabel: 'Last name',
  emailLabel: 'Email',
};

type CopyKey = keyof typeof COPY_DEFAULTS;
type Copy = Record<CopyKey, string>;

const COPY_GROUPS: {
  title: string;
  hint?: string;
  fields: [CopyKey, string][];
}[] = [
  {
    title: 'Header and order summary',
    hint: 'Tokens: {firstName}, {planName}. The fallback is used when the first name is unknown.',
    fields: [
      ['headerTitle', 'Header title'],
      ['headerTitleFallback', 'Header title without a name'],
      ['summaryToggleLabel', 'Summary toggle'],
      ['summaryPlanTemplate', 'Plan line ({plan})'],
      ['summaryAddOnLabel', 'Add-on line note'],
      ['discountTitle', 'Discount title (basic checkout)'],
      ['discountPlaceholder', 'Discount field placeholder'],
      ['applyLabel', 'Apply button'],
      ['changeCouponLabel', 'Remove discount button'],
      ['discountLineTemplate', 'Discount line ({code})'],
      ['shippingLineLabel', 'Shipping line (empty hides it)'],
      ['dueNowLabel', 'Due now'],
      ['totalIfPrescribedLabel', 'Total if prescribed'],
      ['couponUnavailableText', 'Discount codes unavailable'],
      ['couponEmailRequiredText', 'Discount needs a verified email'],
      ['couponInvalidText', 'Discount code rejected'],
    ],
  },
  {
    title: 'Medication',
    hint: 'Cycle tokens: {from}, {to}.',
    fields: [
      ['personalizeTitle', 'Section title'],
      ['personalizeSubtitle', 'Section subtitle'],
      ['medicationTitle', 'Card title'],
      ['medicationTypeLabel', 'Type label'],
      ['medicationDoseLabel', 'Dose label'],
      ['medicationTakeLabel', 'Take label'],
      ['medicationOptionsLabel', 'Options label'],
      ['seeOtherOptionsLabel', 'Other options link'],
      ['changeDoseLabel', 'Change dose link'],
      ['drugDrawerTitle', 'Medication drawer title'],
      ['doseDrawerTitle', 'Dose drawer title'],
      ['selectedLabel', 'Selected label'],
      ['standardDoseLabel', 'Standard dose label'],
      ['cycleSingleTemplate', 'Single cycle'],
      ['cycleRangeTemplate', 'Cycle range'],
      ['cycleOpenTemplate', 'Open-ended cycle'],
    ],
  },
  {
    title: 'Medication recommendation',
    hint: 'Shown when the intake answers point to a preferred medication. Token: {drug}. Empty text hides that message.',
    fields: [
      ['preferredLoadingMessage', 'Checking answers'],
      ['preferredAppliedTemplate', 'Preferred option selected'],
      ['preferredKeptMessage', 'Preference found, selection kept'],
      ['preferredNoneMessage', 'No preference found'],
      ['preferredUnavailableMessage', 'Recommendation unavailable'],
    ],
  },
  {
    title: 'Delivery plans',
    hint: 'Tokens: {amount}, {months}, {days}, {doses}. Prepaid plans that renew use the "Billed every" lines. The dose count shows only for medications dosed weekly; clear it to hide it.',
    fields: [
      ['planTitle', 'Section title'],
      ['planSubtitle', 'Section subtitle'],
      ['recommendedLabel', 'Recommended badge'],
      ['planNames', 'Plan names shown (Old=New, comma-separated)'],
      ['savingsTemplate', 'Savings label'],
      ['perMonthSuffix', 'Per month suffix'],
      ['perDeliverySuffix', 'Per delivery suffix'],
      ['billedMonthlyTemplate', 'Billed monthly'],
      ['billedEveryTemplate', 'Billed every N months'],
      ['billedEveryDaysTemplate', 'Billed every N days'],
      ['prepaidOnceTemplate', 'Prepaid without renewal (months)'],
      ['prepaidOnceDaysTemplate', 'Prepaid without renewal (days)'],
      ['doseCountTemplate', 'Dose count'],
    ],
  },
  {
    title: 'Prepaid plans',
    hint: 'Shown at payment while a prepaid plan’s price loads, fails or expires. The disclaimer under Complete My Order is the agreement to its terms.',
    fields: [
      ['quoteLoadingMessage', 'Price updating'],
      ['quoteRefreshLabel', 'Refresh price button'],
      ['quoteRequiredMessage', 'Price expired'],
    ],
  },
  {
    title: 'Add-ons',
    fields: [
      ['addOnsTitle', 'Section title'],
      ['addOnsSubtitle', 'Section subtitle'],
      ['addOnSavingsTitle', 'Savings note title (empty hides it)'],
      ['addOnSavingsText', 'Savings note text'],
      ['addOnQuantityLabel', 'Quantity label'],
      ['addOnButtonLabel', 'Add button'],
      ['addOnAddedLabel', 'Added state'],
      ['addOnSkipLabel', 'Skip link under the add button (empty hides it)'],
    ],
  },
  {
    title: 'Upsell offer',
    hint: 'Shown once a plan is picked, when "Upsell offer" is set to a pop-up or a slide-up. It offers the first add-on not yet added; Add uses the add-on button text with its price.',
    fields: [
      ['upsellBadge', 'Badge (empty hides it)'],
      ['upsellTitle', 'Heading ({drug} is the product name)'],
      ['upsellProductName', 'Product name (empty uses the catalogue name)'],
      ['upsellDeclineLabel', 'Decline button (empty hides it)'],
    ],
  },
  {
    title: 'Benefits',
    hint: 'Token: {firstName}.',
    fields: [
      ['benefitsTitle', 'Title'],
      ['benefitsTitleFallback', 'Title without a name'],
      ['checkoutJumpLabel', 'Jump to checkout button'],
    ],
  },
  {
    title: 'Shipping',
    fields: [
      ['checkoutTitle', 'Checkout title'],
      ['breadcrumbRoot', 'Breadcrumb before the Shipping and Payment titles ("Checkout"); empty keeps the title alone'],
      ['checkoutSubtitle', 'Checkout subtitle'],
      ['shippingTitle', 'Shipping card title'],
      ['firstNameLabel', 'First name (shown only when the profile lacks it)'],
      ['lastNameLabel', 'Last name (shown only when the profile lacks it)'],
      ['emailLabel', 'Email (shown only when the profile lacks it)'],
      ['savedAddressesLabel', 'Saved addresses label'],
      ['newAddressLabel', 'New address option'],
      ['savedAddressesLoadingText', 'Saved addresses loading'],
      ['streetLabel', 'Street label'],
      ['streetPlaceholder', 'Street placeholder'],
      ['address2Label', 'Address 2 label'],
      ['address2Placeholder', 'Address 2 placeholder'],
      ['cityLabel', 'City label'],
      ['cityPlaceholder', 'City placeholder'],
      ['stateLabel', 'State label'],
      ['statePlaceholder', 'State placeholder'],
      ['zipLabel', 'Zip label'],
      ['zipPlaceholder', 'Zip placeholder'],
    ],
  },
  {
    title: 'Payment and completion',
    fields: [
      ['paymentTitle', 'Payment card title'],
      ['paymentNote', 'Note under the payment title (empty hides it)'],
      ['cancelNote', 'Cancel note (empty hides it)'],
      ['completeOrderLabel', 'Complete order button'],
      ['processingLabel', 'Processing label'],
      [
        'paymentDisclaimer',
        'Disclaimer under Complete My Order (empty hides it)',
      ],
      ['securityNote', 'Security note (empty hides it)'],
      ['supportLabel', 'Support label'],
      ['supportPhone', 'Support phone (empty hides it)'],
    ],
  },
  {
    title: 'Status messages',
    fields: [
      ['unavailableMessage', 'No enrollment'],
      ['emptyPlanMessage', 'No plan options'],
      ['planRequiredMessage', 'No plan chosen yet'],
      ['verificationRequiredMessage', 'Verification required'],
      ['incompleteDetailsMessage', 'Missing details'],
      ['zipStateMismatchMessage', 'ZIP in another state ({zip}, {zipState}, {state})'],
      ['invalidEmailMessage', 'Invalid email'],
      ['ineligibleStateMessage', 'State not eligible ({plan}, {state})'],
      ['paymentLoadingMessage', 'Payment still loading'],
      ['selectionChangedMessage', 'Selection changed during payment'],
      ['paymentConfirmedMessage', 'Payment confirmed'],
      ['submitErrorMessage', 'Order not submitted'],
      ['retryLabel', 'Retry button'],
      ['submitPendingMessage', 'Order sent, not confirmed yet'],
      ['portalLinkLabel', 'Patient portal link'],
      ['portalLinkUrl', 'Patient portal URL'],
      ['orderSuccessMessage', 'Order placed (before the account opens)'],
      ['paymentErrorHint', 'Next step under a card error'],
      ['orderSubmittedMessage', 'Order already submitted'],
      ['paymentRequiredMessage', 'Payment missing at submit'],
    ],
  },
];

const readCopy = (block: BlockData): Copy => {
  const data = block as Record<string, unknown>;
  const copy = {} as Copy;
  for (const key of Object.keys(COPY_DEFAULTS) as CopyKey[]) {
    copy[key] =
      typeof data[key] === 'string'
        ? (data[key] as string)
        : COPY_DEFAULTS[key];
  }
  return copy;
};

const readBenefits = (block: BlockData): Benefit[] =>
  Array.isArray(block.benefits) ? block.benefits : DEFAULT_BENEFITS;

const readDisclaimers = (block: BlockData): string[] =>
  Array.isArray(block.disclaimers)
    ? block.disclaimers.filter((line: unknown) => typeof line === 'string')
    : [];

// ============================================================================
// Multi-page checkout: Shipping, then Payment, with Your plan first in the three-page one
// ============================================================================

const STEP_COPY_DEFAULTS = {
  selectionContinueLabel: 'Continue to shipping',
  selectionMissingMessage: 'Almost done! Please choose a medication and plan to continue.',
  shippingContinueLabel: 'Continue to payment',
  shipToTemplate: 'Shipping to {address}',
  editAddressLabel: 'Edit',
  addressMissingMessage: 'Almost done! Please enter your shipping address to continue.',
  addressMissingLabel: 'Go to shipping',
  orderRecapTitle: 'Your order',
  changeChoicesLabel: 'Change',
};

type StepCopyKey = keyof typeof STEP_COPY_DEFAULTS;
type StepCopy = Record<StepCopyKey, string>;

const STEP_COPY_GROUP: {
  title: string;
  hint?: string;
  fields: [StepCopyKey, string][];
} = {
  title: 'Multi-page checkout',
  hint: 'Token: {address}. Your plan and Shipping use their Continue buttons; Payment shows the address line and the missing-address notice.',
  fields: [
    ['selectionContinueLabel', 'Your plan: Continue button'],
    ['selectionMissingMessage', 'Your plan: nothing chosen yet'],
    ['shippingContinueLabel', 'Shipping: Continue button'],
    ['shipToTemplate', 'Payment: address line'],
    ['editAddressLabel', 'Payment: edit address link'],
    ['addressMissingMessage', 'Payment: no address yet'],
    ['addressMissingLabel', 'Payment: link back to shipping'],
    ['orderRecapTitle', 'Payment, basic look: order recap title'],
    ['changeChoicesLabel', 'Payment, basic look: link back to Your plan'],
  ],
};

const readStepCopy = (block: BlockData): StepCopy => {
  const data = block as Record<string, unknown>;
  const copy = {} as StepCopy;
  for (const key of Object.keys(STEP_COPY_DEFAULTS) as StepCopyKey[]) {
    copy[key] =
      typeof data[key] === 'string'
        ? (data[key] as string)
        : STEP_COPY_DEFAULTS[key];
  }
  return copy;
};

// An intake answer that points to a medication, used when UniEMR's preferred-drug lookup returns nothing.
// `medication` is a word in the drug's name, such as the molecule.
interface PreferredMedicationRule {
  fieldName: string;
  answer: string;
  medication: string;
}

// Ivy's GLP-1 intakes: a recent GLP-1 answer comes first, so it wins over an older answer to the medication question.
const DEFAULT_PREFERRED_MEDICATION_RULES: PreferredMedicationRule[] = [
  {
    fieldName: 'selectablebox138t8r',
    answer: 'Yes, tirzepatide (like Zepbound or Mounjaro)',
    medication: 'Tirzepatide',
  },
  {
    fieldName: 'selectablebox138t8r',
    answer: 'Yes, semaglutide (like Ozempic, Wegovy, or Rybelsus)',
    medication: 'Semaglutide',
  },
  {
    fieldName: 'selectablebox2tbsa3',
    answer: 'Compounded Tirzepatide',
    medication: 'Tirzepatide',
  },
  {
    fieldName: 'selectablebox2tbsa3',
    answer: 'Compounded Semaglutide',
    medication: 'Semaglutide',
  },
];

const readPreferredMedicationRules = (
  block: BlockData,
): PreferredMedicationRule[] =>
  Array.isArray(block.preferredMedicationRules)
    ? block.preferredMedicationRules.filter(
        (rule: any) =>
          rule &&
          typeof rule.fieldName === 'string' &&
          typeof rule.answer === 'string' &&
          typeof rule.medication === 'string',
      )
    : [];

// ============================================================================
// Builder
// ============================================================================

const builderInputClass =
  'h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm';

const CheckoutBuilderForm: React.FC<
  ContentBlockItemProps & { step?: 'single' | 'selection' | 'shipping' | 'payment' }
> = ({ data, onUpdate, step = 'single' }) => {
  const copy = readCopy(data);
  const stepCopy = readStepCopy(data);
  const rules = readPreferredMedicationRules(data);
  const benefits = readBenefits(data);
  const disclaimers = readDisclaimers(data);
  const handleUpdate = (field: string, next: unknown) =>
    onUpdate?.({ ...data, [field]: next });
  const updateRule = (
    index: number,
    field: keyof PreferredMedicationRule,
    next: string,
  ) =>
    handleUpdate(
      'preferredMedicationRules',
      rules.map((rule, position) =>
        position === index ? { ...rule, [field]: next } : rule,
      ),
    );

  return (
    <div className="space-y-4 text-sm">
      {/* Your plan and Shipping store nothing of their own: the choices and the address go to the checkout draft, and
          Payment submits the order. */}
      {step === 'selection' || step === 'shipping' ? null : (
        <div className="space-y-1">
          <label htmlFor="spc-fieldName" className="block font-medium">
            Field Name *
          </label>
          <input
            id="spc-fieldName"
            value={data.fieldName || ''}
            onChange={(event) => handleUpdate('fieldName', event.target.value)}
            placeholder={CHECKOUT_FIELD_NAME}
            className={builderInputClass}
          />
          <p className="text-xs text-gray-500">
            Stores the payment confirmation for this checkout.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={data.showDrugImages ?? true}
            onChange={(event) =>
              handleUpdate('showDrugImages', event.target.checked)
            }
          />
          Show medication images
        </label>
        <label className="block space-y-1">
          <span>Price next to other options</span>
          <select
            value={data.optionPriceDisplay ?? 'off'}
            onChange={(event) =>
              handleUpdate('optionPriceDisplay', event.target.value)
            }
            className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="off">Hide</option>
            <option value="plus">Show what it adds (+$)</option>
            <option value="plusMinus">
              Show the difference from the selected one (+$ / -$)
            </option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={data.showTitrationOptions ?? true}
            onChange={(event) =>
              handleUpdate('showTitrationOptions', event.target.checked)
            }
          />
          Show the Change dose option
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={data.counterpartOptionsOnly ?? false}
            onChange={(event) =>
              handleUpdate('counterpartOptionsOnly', event.target.checked)
            }
          />
          See other options: only the selected medication and its counterpart
        </label>
        {step === 'single' || step === 'payment' ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={data.floatingCompleteButton ?? true}
              onChange={(event) =>
                handleUpdate('floatingCompleteButton', event.target.checked)
              }
            />
            Float Complete My Order at the bottom while it is off screen
          </label>
        ) : null}
        {step === 'selection' || step === 'payment' ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={data.look === 'basic'}
              onChange={(event) =>
                handleUpdate('look', event.target.checked ? 'basic' : undefined)
              }
            />
            Basic look: one column, no order summary card (Bask-style)
          </label>
        ) : null}
        {(
          <label className="block space-y-1">
            <span>
              {step === 'shipping'
                ? 'Upsell offer when Continue to payment is tapped'
                : 'Upsell offer after a plan is picked'}
            </span>
            <select
              value={data.upsellModal ?? 'off'}
              onChange={(event) =>
                handleUpdate('upsellModal', event.target.value)
              }
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            >
              <option value="off">Off</option>
              <option value="popup">Pop-up in the middle of the screen</option>
              <option value="slideup">Slide-up from the bottom</option>
            </select>
          </label>
        )}
      </div>

      {COPY_GROUPS.map((group) => (
        <details
          key={group.title}
          className="rounded-md border border-gray-200 p-3"
        >
          <summary className="cursor-pointer font-medium">
            {group.title}
          </summary>
          <div className="mt-3 space-y-3">
            {group.hint ? (
              <p className="text-xs text-gray-500">{group.hint}</p>
            ) : null}
            {group.fields.map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label
                  htmlFor={`spc-${key}`}
                  className="block text-xs font-medium text-gray-700"
                >
                  {label}
                </label>
                {COPY_DEFAULTS[key].length > 60 ? (
                  <textarea
                    id={`spc-${key}`}
                    value={copy[key]}
                    onChange={(event) => handleUpdate(key, event.target.value)}
                    rows={2}
                    className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
                  />
                ) : (
                  <input
                    id={`spc-${key}`}
                    value={copy[key]}
                    onChange={(event) => handleUpdate(key, event.target.value)}
                    className={builderInputClass}
                  />
                )}
              </div>
            ))}
          </div>
        </details>
      ))}

      {step === 'single' ? null : (
        <details className="rounded-md border border-gray-200 p-3">
          <summary className="cursor-pointer font-medium">
            {STEP_COPY_GROUP.title}
          </summary>
          <div className="mt-3 space-y-3">
            {STEP_COPY_GROUP.hint ? (
              <p className="text-xs text-gray-500">{STEP_COPY_GROUP.hint}</p>
            ) : null}
            {STEP_COPY_GROUP.fields.map(([key, label]) => (
              <div key={key} className="space-y-1">
                <label
                  htmlFor={`spc-${key}`}
                  className="block text-xs font-medium text-gray-700"
                >
                  {label}
                </label>
                {STEP_COPY_DEFAULTS[key].length > 60 ? (
                  <textarea
                    id={`spc-${key}`}
                    value={stepCopy[key]}
                    onChange={(event) => handleUpdate(key, event.target.value)}
                    rows={2}
                    className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
                  />
                ) : (
                  <input
                    id={`spc-${key}`}
                    value={stepCopy[key]}
                    onChange={(event) => handleUpdate(key, event.target.value)}
                    className={builderInputClass}
                  />
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {step === 'single' ? null : (
        <details className="rounded-md border border-gray-200 p-3">
          <summary className="cursor-pointer font-medium">
            Preferred medication rules
          </summary>
          <div className="mt-3 space-y-3">
            <p className="text-xs text-gray-500">
              Used when UniEMR&apos;s preferred-drug lookup names nothing. The
              first rule whose field holds its answer picks the medication with
              that word in its name, unless the patient has already chosen.
              Each checkout page reads its own list, so keep them all the
              same.
            </p>
            {rules.map((rule, index) => (
              <div key={index} className="space-y-2 rounded-md bg-gray-50 p-2">
                <div className="flex gap-2">
                  <input
                    aria-label={`Rule ${index + 1} field name`}
                    value={rule.fieldName}
                    onChange={(event) =>
                      updateRule(index, 'fieldName', event.target.value)
                    }
                    placeholder="Field name"
                    className={builderInputClass}
                  />
                  <button
                    type="button"
                    aria-label={`Remove rule ${index + 1}`}
                    onClick={() =>
                      handleUpdate(
                        'preferredMedicationRules',
                        rules.filter((_, position) => position !== index),
                      )
                    }
                    className="shrink-0 rounded-md border border-gray-300 px-2"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <input
                  aria-label={`Rule ${index + 1} answer`}
                  value={rule.answer}
                  onChange={(event) =>
                    updateRule(index, 'answer', event.target.value)
                  }
                  placeholder="Answer"
                  className={builderInputClass}
                />
                <input
                  aria-label={`Rule ${index + 1} medication`}
                  value={rule.medication}
                  onChange={(event) =>
                    updateRule(index, 'medication', event.target.value)
                  }
                  placeholder="Medication (a word in its name)"
                  className={builderInputClass}
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                handleUpdate('preferredMedicationRules', [
                  ...rules,
                  { fieldName: '', answer: '', medication: '' },
                ])
              }
              className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1"
            >
              <Plus className="size-4" /> Add rule
            </button>
          </div>
        </details>
      )}

      <details className="rounded-md border border-gray-200 p-3">
        <summary className="cursor-pointer font-medium">Benefits list</summary>
        <div className="mt-3 space-y-3">
          {benefits.map((benefit, index) => (
            <div key={index} className="space-y-2 rounded-md bg-gray-50 p-2">
              <div className="flex gap-2">
                <select
                  aria-label={`Benefit ${index + 1} icon`}
                  value={benefit.icon}
                  onChange={(event) =>
                    handleUpdate(
                      'benefits',
                      benefits.map((entry, position) =>
                        position === index
                          ? {
                              ...entry,
                              icon: event.target.value as BenefitIcon,
                            }
                          : entry,
                      ),
                    )
                  }
                  className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  {Object.keys(BENEFIT_ICONS).map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Benefit ${index + 1} title`}
                  value={benefit.title}
                  onChange={(event) =>
                    handleUpdate(
                      'benefits',
                      benefits.map((entry, position) =>
                        position === index
                          ? { ...entry, title: event.target.value }
                          : entry,
                      ),
                    )
                  }
                  placeholder="Title"
                  className={builderInputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove benefit ${index + 1}`}
                  onClick={() =>
                    handleUpdate(
                      'benefits',
                      benefits.filter((_, position) => position !== index),
                    )
                  }
                  className="shrink-0 rounded-md border border-gray-300 px-2"
                >
                  <X className="size-4" />
                </button>
              </div>
              <input
                aria-label={`Benefit ${index + 1} description`}
                value={benefit.description}
                onChange={(event) =>
                  handleUpdate(
                    'benefits',
                    benefits.map((entry, position) =>
                      position === index
                        ? { ...entry, description: event.target.value }
                        : entry,
                    ),
                  )
                }
                placeholder="Description"
                className={builderInputClass}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              handleUpdate('benefits', [
                ...benefits,
                { icon: 'check', title: '', description: '' },
              ])
            }
            className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1"
          >
            <Plus className="size-4" /> Add benefit
          </button>
        </div>
      </details>

      <details className="rounded-md border border-gray-200 p-3">
        <summary className="cursor-pointer font-medium">Disclaimers</summary>
        <div className="mt-3 space-y-3">
          <p className="text-xs text-gray-500">
            Extra lines under Complete My Order, after the payment disclaimer.
          </p>
          {disclaimers.map((line, index) => (
            <div key={index} className="flex gap-2">
              <textarea
                aria-label={`Disclaimer ${index + 1}`}
                value={line}
                onChange={(event) =>
                  handleUpdate(
                    'disclaimers',
                    disclaimers.map((entry, position) =>
                      position === index ? event.target.value : entry,
                    ),
                  )
                }
                rows={2}
                className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm"
              />
              <button
                type="button"
                aria-label={`Remove disclaimer ${index + 1}`}
                onClick={() =>
                  handleUpdate(
                    'disclaimers',
                    disclaimers.filter((_, position) => position !== index),
                  )
                }
                className="shrink-0 self-start rounded-md border border-gray-300 px-2 py-2"
              >
                <X className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => handleUpdate('disclaimers', [...disclaimers, ''])}
            className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1"
          >
            <Plus className="size-4" /> Add disclaimer
          </button>
        </div>
      </details>
    </div>
  );
};

type EnrollmentModule = any;

// ============================================================================
// Formatting and data helpers
// ============================================================================

// The first three digits of a US ZIP give its state (USPS prefixes). Territory and military
// prefixes (PR, VI, GU, APO/FPO) are left out on purpose: those ZIPs are not checked.
const ZIP3_STATES: [number, number, string][] = [
  [5, 5, 'NY'], [10, 27, 'MA'], [28, 29, 'RI'], [30, 38, 'NH'], [39, 49, 'ME'],
  [50, 54, 'VT'], [55, 55, 'MA'], [56, 59, 'VT'], [60, 69, 'CT'], [70, 89, 'NJ'],
  [100, 149, 'NY'], [150, 196, 'PA'], [197, 199, 'DE'], [200, 200, 'DC'], [201, 201, 'VA'],
  [202, 205, 'DC'], [206, 219, 'MD'], [220, 246, 'VA'], [247, 268, 'WV'], [270, 289, 'NC'],
  [290, 299, 'SC'], [300, 319, 'GA'], [320, 339, 'FL'], [341, 349, 'FL'], [350, 369, 'AL'],
  [370, 385, 'TN'], [386, 397, 'MS'], [398, 399, 'GA'], [400, 427, 'KY'], [430, 459, 'OH'],
  [460, 479, 'IN'], [480, 499, 'MI'], [500, 528, 'IA'], [530, 549, 'WI'], [550, 567, 'MN'],
  [569, 569, 'DC'], [570, 577, 'SD'], [580, 588, 'ND'], [590, 599, 'MT'], [600, 629, 'IL'],
  [630, 658, 'MO'], [660, 679, 'KS'], [680, 693, 'NE'], [700, 714, 'LA'], [716, 729, 'AR'],
  [730, 732, 'OK'], [733, 733, 'TX'], [734, 749, 'OK'], [750, 799, 'TX'], [800, 816, 'CO'],
  [820, 831, 'WY'], [832, 838, 'ID'], [840, 847, 'UT'], [850, 865, 'AZ'], [870, 884, 'NM'],
  [885, 885, 'TX'], [889, 898, 'NV'], [900, 961, 'CA'], [967, 968, 'HI'], [970, 979, 'OR'],
  [980, 994, 'WA'], [995, 999, 'AK'],
];

// ZIPs that sit across a state line, or belong to a state other than their prefix's: they pass
// for these states too.
const ZIP_EXTRA_STATES: Record<string, string[]> = {
  '03579': ['ME'], '06390': ['NY'], '20588': ['MD'], '42223': ['TN'], '57724': ['MT'], '59221': ['ND'],
  '63673': ['IL'], '71749': ['LA'], '73949': ['TX'], '75502': ['AR'], '79837': ['NM'],
  '81137': ['NM'], '82082': ['NE'], '83414': ['WY'], '84536': ['AZ'], '86044': ['UT'],
  '86514': ['UT', 'NM'], '86515': ['NM'], '87328': ['AZ'], '88063': ['TX'], '89439': ['CA'],
  '97635': ['CA'], '99362': ['OR'],
};

// The states a ZIP belongs to; empty when the ZIP isn't checked.
const zipStates = (zip: string | null | undefined): string[] => {
  const five = String(zip ?? '').trim().slice(0, 5);
  if (!/^\d{5}$/.test(five)) return [];
  const prefix = Number(five.slice(0, 3));
  const base = ZIP3_STATES.filter(([from, to]) => prefix >= from && prefix <= to).map(
    ([, , state]) => state,
  );
  return base.length ? [...base, ...(ZIP_EXTRA_STATES[five] ?? [])] : [];
};

const stateName = (code: string): string =>
  US_STATES.find(([value]) => value === code)?.[1] ?? code;

// "Unfortunately, GLP-1 Weight Loss can't be prescribed in Texas." Tokens {plan} and {state}.
const ineligibleStateText = (module: any, copy: Copy, address: any): string =>
  fill(copy.ineligibleStateMessage, {
    plan: String(module?.plan?.name ?? '').trim() || 'this plan',
    state: address?.state ? stateName(address.state) : 'your state',
  });

// "ZIP 27601 is in North Carolina, not Arizona." when the ZIP and the State disagree.
const zipStateError = (address: any, copy: Copy): string | null => {
  const states = zipStates(address?.zip);
  const picked = String(address?.state ?? '').trim().toUpperCase();
  if (!states.length || !picked || states.includes(picked)) return null;
  return fill(copy.zipStateMismatchMessage, {
    zip: String(address.zip).trim().slice(0, 5),
    zipState: stateName(states[0]),
    state: stateName(picked),
  });
};

const US_STATES: [string, string][] = [
  ['AL', 'Alabama'],
  ['AK', 'Alaska'],
  ['AZ', 'Arizona'],
  ['AR', 'Arkansas'],
  ['CA', 'California'],
  ['CO', 'Colorado'],
  ['CT', 'Connecticut'],
  ['DE', 'Delaware'],
  ['DC', 'District of Columbia'],
  ['FL', 'Florida'],
  ['GA', 'Georgia'],
  ['HI', 'Hawaii'],
  ['ID', 'Idaho'],
  ['IL', 'Illinois'],
  ['IN', 'Indiana'],
  ['IA', 'Iowa'],
  ['KS', 'Kansas'],
  ['KY', 'Kentucky'],
  ['LA', 'Louisiana'],
  ['ME', 'Maine'],
  ['MD', 'Maryland'],
  ['MA', 'Massachusetts'],
  ['MI', 'Michigan'],
  ['MN', 'Minnesota'],
  ['MS', 'Mississippi'],
  ['MO', 'Missouri'],
  ['MT', 'Montana'],
  ['NE', 'Nebraska'],
  ['NV', 'Nevada'],
  ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'],
  ['NM', 'New Mexico'],
  ['NY', 'New York'],
  ['NC', 'North Carolina'],
  ['ND', 'North Dakota'],
  ['OH', 'Ohio'],
  ['OK', 'Oklahoma'],
  ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'],
  ['SD', 'South Dakota'],
  ['TN', 'Tennessee'],
  ['TX', 'Texas'],
  ['UT', 'Utah'],
  ['VT', 'Vermont'],
  ['VA', 'Virginia'],
  ['WA', 'Washington'],
  ['WV', 'West Virginia'],
  ['WI', 'Wisconsin'],
  ['WY', 'Wyoming'],
];

// The price shown beside an option in the "See other options" and "Change dose"
// lists. 'off' shows none, 'plus' shows what the option adds to the plan, and
// 'plusMinus' shows how much more or less each other option costs than the
// selected one.
const optionPriceAside = (
  mode: string,
  price: number,
  selectedPrice: number,
  selected: boolean,
): string | undefined => {
  if (mode === 'plusMinus') {
    const diff = price - selectedPrice;
    if (selected || Math.abs(diff) < 0.005) return undefined;
    return `${diff > 0 ? '+' : '-'}${formatMoney(Math.abs(diff))}`;
  }
  if (mode === 'plus') return price > 0 ? `+${formatMoney(price)}` : undefined;
  return undefined;
};

const formatMoney = (amount: number, exact = false): string => {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: exact || value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
};

const fill = (
  template: string,
  tokens: Record<string, string | number | null | undefined>,
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in tokens ? String(tokens[key] ?? '') : match,
  );

const hasText = (value: unknown): boolean =>
  typeof value === 'string' && value.trim() !== '';

const dataObject = (value: unknown): Record<string, any> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};

const capitalize = (value: unknown): string => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? text[0].toUpperCase() + text.slice(1) : '';
};

const expandHex = (color: string): string | null => {
  const hex = color.trim().replace('#', '');

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return hex
      .split('')
      .map((char) => char + char)
      .join('');
  }

  return /^[0-9a-fA-F]{6}$/.test(hex) ? hex : null;
};

// Mixes `amount` (0-1) of a colour into white or black. Hex colours give hex, which Stripe's appearance
// options need; any other CSS colour falls back to color-mix.
const mix = (
  color: string,
  amount: number,
  base: 'white' | 'black',
): string => {
  const hex = expandHex(color);

  if (!hex) {
    return `color-mix(in srgb, ${color} ${Math.round(amount * 100)}%, ${base})`;
  }

  const target = base === 'white' ? 255 : 0;
  const channel = (start: number) =>
    Math.round(
      Number.parseInt(hex.slice(start, start + 2), 16) * amount +
        target * (1 - amount),
    )
      .toString(16)
      .padStart(2, '0');

  return `#${channel(0)}${channel(2)}${channel(4)}`;
};

const withAlpha = (color: string, alpha: number): string =>
  `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;

const getPrimaryPhoto = (
  photos:
    | Array<{ url?: string | null; is_primary?: boolean }>
    | null
    | undefined,
): string | null => {
  if (!photos?.length) {
    return null;
  }

  return (
    photos.find((photo) => photo.is_primary)?.url ?? photos[0]?.url ?? null
  );
};

const getDrugImage = (drug: any): string | null =>
  getPrimaryPhoto(drug?.merchant_drug?.photos);

const getPhaseImage = (phase: any, drug: any): string | null =>
  getPrimaryPhoto(phase?.local_merchant_drug?.photos) ?? getDrugImage(drug);

const getPhaseDrugName = (phase: any, drug: any): string =>
  phase?.local_merchant_drug?.display_name ||
  phase?.drug_name ||
  drug?.drug_name ||
  'Medication';

const getActivePhases = (drug: any): any[] =>
  drug?.has_phases
    ? (drug?.phases ?? []).filter((phase: any) => phase?.is_active)
    : [];

const getSelectedPhase = (
  drug: any,
  phaseId: string | null,
): any | null =>
  phaseId
    ? (getActivePhases(drug).find((phase: any) => phase.id === phaseId) ?? null)
    : null;

const phaseCycleLabel = (copy: Copy, phase: any): string => {
  if (phase.phase_to === null || phase.phase_to === undefined) {
    return fill(copy.cycleOpenTemplate, { from: phase.phase_from });
  }

  return fill(
    phase.phase_from === phase.phase_to
      ? copy.cycleSingleTemplate
      : copy.cycleRangeTemplate,
    {
      from: phase.phase_from,
      to: phase.phase_to,
    },
  );
};

const getAddOnUnitPrice = (
  drug: any,
  phaseId: string | null,
): number => {
  const phase = getSelectedPhase(drug, phaseId);
  if (phase?.add_on_price != null) {
    return Number(phase.add_on_price) || 0;
  }

  return Number(drug?.add_on_price ?? 0) || 0;
};

const describeAddress = (address: any): string =>
  [
    address?.line1,
    address?.line2,
    address?.city,
    [address?.state, address?.zip].filter(Boolean).join(' '),
  ]
    .filter(hasText)
    .join(', ');

// ============================================================================
// Checkout contract (ported from the VisualCheckout block)
// ============================================================================

// A prepaid plan is a server quote: a checkout UUID plus amounts in cents and the renewal terms.
interface BillingPurchase {
  checkout_uuid: string;
  quote: any;
}

interface PrepaidState {
  purchase: BillingPurchase | null;
}

// Prepaid plans need the quote and checkout calls, which only the EMR enrollment utils provide.
const supportsPrepaid = (
  module: EnrollmentModule | undefined,
): boolean =>
  typeof module?.quoteBillingOption === 'function' &&
  typeof module?.cancelBillingCheckout === 'function' &&
  typeof module?.getSelectedEmrBillingOptionId === 'function';

const selectedBillingOptionId = (
  module: EnrollmentModule,
): number | null =>
  supportsPrepaid(module)
    ? (module.getSelectedEmrBillingOptionId() ?? null)
    : null;

const findBillingOption = (
  module: EnrollmentModule,
  id: number | null,
): any | null =>
  id == null
    ? null
    : ((module.plan?.billing_options ?? []).find(
        (option: any) => option.id === id && option.is_active !== false,
      ) ?? null);

const quoteIsLive = (quote: any): boolean =>
  Boolean(quote && Number(quote.expires_at) > Date.now() / 1000);

// Prepaid amounts come from the quote. Until it arrives, the plan card's price stands in and payment waits. The base
// price leaves out the medication, so the summary would jump when the quote lands.
const prepaidAmounts = (
  module: EnrollmentModule,
  purchase: BillingPurchase | null,
) => {
  const option = findBillingOption(module, selectedBillingOptionId(module));
  if (!option) return null;
  const quote = purchase?.quote ?? null;
  if (quote) {
    const subtotal = Number(quote.subtotal_cents ?? 0) / 100;
    const discount = Number(quote.discount_cents ?? 0) / 100;
    return {
      option,
      quote,
      subtotal,
      discount,
      total: Number(quote.net_cents ?? (subtotal - discount) * 100) / 100,
      couponCode: String(quote.terms?.coupon_code || ''),
    };
  }
  const choice = (module.getEmrBillingChoices?.() ?? []).find(
    (candidate: any) => candidate.billingOptionId === option.id,
  );
  const subtotal =
    choice?.price != null
      ? Number(choice.price) || 0
      : Number(option.base_price_cents ?? 0) / 100;
  return {
    option,
    quote: null,
    subtotal,
    discount: 0,
    total: subtotal,
    couponCode: '',
  };
};

const checkoutPricing = (
  module: EnrollmentModule,
  purchase: BillingPurchase | null = null,
): {
  subtotal: number;
  discount: number;
  total: number;
  couponCode: string;
} => {
  const prepaid = prepaidAmounts(module, purchase);
  if (prepaid) {
    const { subtotal, discount, total, couponCode } = prepaid;
    return { subtotal, discount, total, couponCode };
  }
  const selection = dataObject(module.getEmrCheckoutSelectionState?.());
  const coupon = dataObject(module.getCheckoutCouponData?.());
  const subtotal = Math.max(
    0,
    Number(
      selection.total ??
        module.calculateEmrVariantTotal?.() ??
        coupon.subtotal ??
        0,
    ),
  );
  const discount = coupon.couponCode
    ? Math.min(subtotal, Math.max(0, Number(coupon.discountAmount ?? 0)))
    : 0;

  return {
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    couponCode: String(coupon.couponCode || ''),
  };
};

// Any write that changes pricing or the patient email makes an applied coupon stale.
const invalidateCoupon = (module: EnrollmentModule): void => {
  if (dataObject(module.getCheckoutCouponData?.()).couponCode) {
    module.setCheckoutCouponData?.(null);
  }
};

const stableCheckoutValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stableCheckoutValue);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, stableCheckoutValue(entry)]),
    );
  return value;
};

const checkoutState = (
  module: EnrollmentModule,
  purchase: BillingPurchase | null = null,
) => {
  const selection = module.getEmrCheckoutSelectionState?.();
  const draft = module.getCheckoutData?.();
  const prepaid = prepaidAmounts(module, purchase);
  const chargeMode: string =
    prepaid?.quote?.terms?.charge_mode ??
    module.getChargeMode?.() ??
    'save_only';
  const subtotal =
    prepaid?.subtotal ??
    selection?.total ??
    module.calculateEmrVariantTotal?.() ??
    module.calculateEmrTotal?.() ??
    0;
  const total = prepaid?.total ?? draft?.total ?? subtotal;
  // The prepaid keys stay undefined for per-refill billing, which JSON drops, so that signature is unchanged.
  const signature = JSON.stringify(
    stableCheckoutValue({
      merchant: module.merchant?.id,
      plan: module.slug,
      patient: module.getStoredPatient?.()?.id,
      variant: selection?.variantId,
      drugs: selection?.drugSelection,
      chargeMode,
      subtotal,
      total,
      coupon: prepaid ? prepaid.couponCode || null : draft?.couponCode || null,
      billingOption: prepaid?.option.id,
      billingCheckout: prepaid ? (purchase?.checkout_uuid ?? null) : undefined,
      quote: prepaid ? (prepaid.quote?.hash ?? null) : undefined,
    }),
  );

  return {
    selection,
    draft,
    chargeMode,
    subtotal,
    discount: prepaid?.discount ?? 0,
    total,
    signature,
    billingOptionId: prepaid ? (prepaid.option.id as number) : null,
    quote: prepaid?.quote ?? null,
    // A prepaid hold covers the quoted net amount; a per-refill hold covers the full subtotal.
    displayAmount:
      chargeMode === 'save_and_authorize' && !prepaid ? subtotal : total,
  };
};

const getAuthToken = (
  module: EnrollmentModule | undefined,
): string | null =>
  module?.isEmr && module.isTokenValidated?.()
    ? (module.getPatientAuthToken?.() ?? null)
    : null;

// The plan's billing can collect payment at enrollment submission: the payment form then only saves the card, and the
// platform places the hold or charge at final submit from the checkout data.
const isPaymentDeferred = (module: EnrollmentModule | undefined): boolean =>
  module?.isPaymentDeferred?.() === true;

const isPaymentComplete = (
  answer: unknown,
  module?: EnrollmentModule,
  purchase: BillingPurchase | null = null,
): boolean => {
  const value = dataObject(answer);
  if (!value.complete) return false;
  if (!module) return true;
  if (!getAuthToken(module)) return false;
  const checkout = checkoutState(module, purchase);
  // A prepaid payment stays valid only while its quote is live and the draft carries it as accepted.
  if (
    checkout.billingOptionId != null &&
    (!quoteIsLive(checkout.quote) || !checkout.draft?.billingTermsAccepted)
  )
    return false;
  // With payment at final submit the platform holds against the draft's quote, so the draft must carry the live one.
  if (
    isPaymentDeferred(module) &&
    checkout.billingOptionId != null &&
    (checkout.draft?.billingCheckoutUuid !== purchase?.checkout_uuid ||
      checkout.draft?.billingQuote?.hash !== checkout.quote?.hash)
  )
    return false;

  return (
    Boolean(checkout.draft?.stripePaymentMethodId) &&
    value.paymentMethodId === checkout.draft?.stripePaymentMethodId &&
    value.checkoutSignature === checkout.signature
  );
};

// Contact, address and state: everything the order needs before payment.
const shippingError = (
  module: EnrollmentModule,
  copy: Copy,
): string | null => {
  if (!getAuthToken(module)) return copy.verificationRequiredMessage;
  const patient = module.getCheckoutPatientInfo?.();
  const address = module.getCheckoutAddress?.()?.address;
  if (
    !patient?.first_name?.trim() ||
    !patient.last_name?.trim() ||
    !patient.email?.trim() ||
    !address?.line1?.trim() ||
    !address.city?.trim() ||
    !address.state ||
    // Five digits; a saved address may carry ZIP+4.
    !/^\d{5}(-\d{4})?$/.test(address.zip?.trim() ?? '')
  )
    return copy.incompleteDetailsMessage;
  const zipProblem = zipStateError(address, copy);
  if (zipProblem) return zipProblem;
  if (!module.isValidPatientEmail(patient.email))
    return copy.invalidEmailMessage;
  const eligibility = module.validateAddressStateForEmrPlan(address);
  if (!eligibility.valid)
    return ineligibleStateText(module, copy, address);

  return null;
};

const checkoutError = (
  module: EnrollmentModule,
  copy: Copy,
  prepaid: PrepaidState = { purchase: null },
): string | null => {
  const shipping = shippingError(module, copy);
  if (shipping) return shipping;
  if (
    selectedBillingOptionId(module) != null &&
    !quoteIsLive(prepaid.purchase?.quote)
  )
    return copy.quoteRequiredMessage;

  return null;
};

// The draft carries the accepted quote for a prepaid plan and no billing fields for per-refill billing.
const billingDraft = (
  module: EnrollmentModule,
  checkout: ReturnType<typeof checkoutState>,
  purchase: BillingPurchase | null,
): Record<string, unknown> => {
  if (!supportsPrepaid(module)) return {};
  if (checkout.billingOptionId == null || !purchase)
    return {
      billingOptionId: undefined,
      billingCheckoutUuid: undefined,
      billingQuote: undefined,
      billingTermsAccepted: false,
    };

  return {
    billingOptionId: checkout.billingOptionId,
    billingCheckoutUuid: purchase.checkout_uuid,
    billingQuote: purchase.quote,
    billingTermsAccepted: true,
    // The module drops the quote when the draft coupon differs from the quoted one.
    couponCode: purchase.quote.terms?.coupon_code ?? undefined,
    appliedCoupon: null,
    subtotal: checkout.subtotal,
    discountAmount: checkout.discount,
    finalTotal: checkout.total,
  };
};

const completePayment = (
  module: EnrollmentModule,
  copy: Copy,
  signature: string,
  prepaid: PrepaidState,
  paymentMethodId: string,
  paymentIntentId?: string,
): Record<string, unknown> => {
  const checkout = checkoutState(module, prepaid.purchase);
  if (checkout.signature !== signature)
    throw new Error(copy.selectionChangedMessage);
  const error = checkoutError(module, copy, prepaid);
  if (error) throw new Error(error);
  if (!checkout.draft) throw new Error(copy.incompleteDetailsMessage);
  const intentId = isPaymentDeferred(module) ? undefined : paymentIntentId;
  module.setCheckoutData({
    ...checkout.draft,
    ...billingDraft(module, checkout, prepaid.purchase),
    chargeMode: checkout.chargeMode,
    emrVariantId: checkout.selection?.variantId ?? undefined,
    emrDrugSelection: checkout.selection?.drugSelection,
    patientVitalId: module.getVitalId() ?? undefined,
    stripePaymentMethodId: paymentMethodId,
    stripePaymentIntentId: intentId,
    total: checkout.total,
  });
  module.setCheckoutPaymentData({
    stripePaymentMethodId: paymentMethodId,
    stripePaymentIntentId: intentId,
    total: checkout.total,
  });

  return {
    complete: true,
    checkoutSignature: checkout.signature,
    paymentMethodId,
  };
};

interface PlanChoice {
  key: string;
  variantId: string;
  billingOptionId: number | null;
  name: string;
  amount: number;
  displayPrice: number;
  suffix: string;
  billingLabel: string;
  savings: number;
  savingsLabel: string;
  recommended: boolean;
  // How many times an optional product's per-refill price is charged for this choice.
  addOnUnits: number;
  // "(48 doses)" for a plan of weekly doses; empty otherwise.
  doseLabel: string;
}

// The plan names the block shows in place of the plan's own, from "Old=New" pairs separated by commas or new lines.
const renamePlan = (name: string, names: string): string => {
  for (const pair of names.split(/[,\n]/)) {
    const [from, to] = pair.split('=').map((part) => part.trim());
    if (from && to && from.toLowerCase() === name.trim().toLowerCase())
      return to;
  }
  return name;
};

const choiceKey = (variantId: string, billingOptionId: number | null) =>
  billingOptionId == null
    ? `per_refill:${variantId}`
    : `prepaid:${billingOptionId}`;

// Per-unit add-ons for the chosen medications, as the platform adds them to a variant that has its own price.
const medicationAddOnPerUnit = (module: EnrollmentModule): number => {
  const addOn = (drug: any, phaseId: string | null): number =>
    typeof module.getDrugAddOnPrice === 'function'
      ? Number(module.getDrugAddOnPrice(drug, phaseId)) || 0
      : getAddOnUnitPrice(drug, phaseId);
  let total = 0;
  for (const group of module.getDrugGroups?.() ?? []) {
    const selectedIds: number[] = module.getDrugGroupSelection(group.id) ?? [];
    for (const drug of group.drugs ?? []) {
      if (selectedIds.includes(drug.id))
        total += addOn(drug, module.getGroupDrugPhase(group.id, drug.id));
    }
  }
  for (const drug of module.getStandaloneDrugs?.() ?? []) {
    const phaseId = module.getStandaloneDrugPhase(drug.id);
    const phase = phaseId
      ? (drug.phases ?? []).find((candidate: any) => candidate.id === phaseId)
      : null;
    if (phase?.add_on_price != null) total += Number(phase.add_on_price) || 0;
  }
  return total;
};

// Days between doses for a weekly schedule ("Once weekly", "Twice weekly", "Every 2 weeks"); 0 for any other schedule.
const weeklyDoseIntervalDays = (frequency: unknown): number => {
  const text = String(frequency ?? '').toLowerCase();
  const every = text.match(/every\s+(\d+)\s+weeks?/);
  if (every) return 7 * Number(every[1]);
  if (!/\b(weekly|a week|per week)\b/.test(text)) return 0;
  const times = /\btwice\b/.test(text)
    ? 2
    : /\b(three|3)\s+times\b/.test(text)
      ? 3
      : 1;
  return 7 / times;
};

// Doses in one refill of the chosen medications, from their weekly schedule and days' supply: a 28-day once-weekly
// GLP-1 refill is 4. Before a medication is chosen, the plan's medications count. 0 when a schedule isn't weekly or
// the medications don't agree, so plans without weekly doses show no count.
const dosesPerRefill = (module: EnrollmentModule): number => {
  const chosen: Array<[any, string | null]> = [];
  const offered: Array<[any, string | null]> = [];
  for (const group of module.getDrugGroups?.() ?? []) {
    const selectedIds: any[] = module.getDrugGroupSelection?.(group.id) ?? [];
    for (const drug of group.drugs ?? []) {
      offered.push([drug, null]);
      if (selectedIds.includes(drug.id))
        chosen.push([drug, module.getGroupDrugPhase?.(group.id, drug.id) ?? null]);
    }
  }
  for (const drug of module.getStandaloneDrugs?.() ?? []) {
    offered.push([drug, null]);
    chosen.push([drug, module.getStandaloneDrugPhase?.(drug.id) ?? null]);
  }
  const counts = (chosen.length ? chosen : offered).map(([drug, phaseId]) => {
    const phase = getSelectedPhase(drug, phaseId);
    const interval = weeklyDoseIntervalDays(phase?.frequency ?? drug?.frequency);
    const days = Number(phase?.days_supply ?? drug?.days_supply ?? 0);
    return interval > 0 && days > 0 ? Math.round(days / interval) : 0;
  });
  return counts.length > 0 && counts.every((count) => count === counts[0])
    ? counts[0]
    : 0;
};

// Every purchase choice for the plan: per-refill variants plus, with the EMR utils, prepaid billing options.
const planChoices = (
  module: EnrollmentModule,
  copy: Copy,
  purchase: BillingPurchase | null,
): PlanChoice[] => {
  const prepaidAllowed = supportsPrepaid(module);
  const variantPrice = (variant: any): number =>
    module.getVariantPrice?.(variant) ??
    Number(variant.price ?? variant.calculated_price ?? 0);
  const raw: any[] =
    typeof module.getEmrBillingChoices === 'function'
      ? module.getEmrBillingChoices()
      : (module.getVariants?.() ?? []).map((variant: any) => ({
          key: choiceKey(variant.id, null),
          variantId: variant.id,
          billingOptionId: null,
          label: variant.name || module.getVariantLabel?.(variant) || '',
          price: variantPrice(variant),
          supplyCount: 1,
          isDefault: false,
          variant,
        }));
  const choices = raw.filter(
    (choice) => choice.billingOptionId == null || prepaidAllowed,
  );
  const addOnPerUnit = medicationAddOnPerUnit(module);
  // Optional medications show as their own line in the order summary, so plan prices leave them out and stay as advertised.
  const optionalPerUnit = (module.getOptionalDrugs?.() ?? [])
    .filter((drug: any) => module.isOptionalDrugSelected?.(drug.id))
    .reduce(
      (sum: number, drug: any) => sum + (Number(module.getDrugPrice?.(drug)) || 0),
      0,
    );
  const options: any[] = module.plan?.billing_options ?? [];
  const selectedKey = choiceKey(
    module.getSelectedEmrVariantId?.() ?? '',
    selectedBillingOptionId(module),
  );
  const quote = purchase?.quote ?? null;

  const days = (choice: any): number =>
    Number(choice.variant?.default_refill_cycle_days ?? 0) *
    Math.max(1, Number(choice.supplyCount ?? 1));
  const months = (choice: any): number =>
    days(choice) > 0 && days(choice) % 30 === 0
      ? days(choice) / 30
      : days(choice) > 0 && days(choice) % 28 === 0
        ? days(choice) / 28
        : 0;
  const amount = (choice: any): number => {
    if (choice.billingOptionId != null)
      return choice.key === selectedKey && quote
        ? Number(quote.subtotal_cents ?? 0) / 100
        : Number(choice.price) || 0;
    const variant = choice.variant;
    const price = Number(choice.price) || 0;
    // The EMR utils price a per-refill choice with the whole selection once medications are chosen; only a bare variant price still needs the add-ons.
    if (variant?.price == null || price !== variantPrice(variant)) return price;
    const bundle = Math.max(
      1,
      Number(variant.default_dispense_bundle_size ?? 1),
    );
    return price + addOnPerUnit * bundle;
  };
  // A prepaid bundle ships its variant's refill supplyCount times, so a 12-month bundle counts 12 months of add-ons.
  const addOnUnits = (choice: any): number =>
    Math.max(1, Number(choice.supplyCount ?? 1)) *
    Math.max(1, Number(choice.variant?.default_dispense_bundle_size ?? 1));
  const billingOption = (choice: any): any =>
    choice.billingOptionId != null
      ? options.find((candidate) => candidate.id === choice.billingOptionId)
      : null;
  // The selected optional medications inside a choice's price; an inclusive bundle price has none.
  const optionalPart = (choice: any): number =>
    billingOption(choice)?.pricing_rules?.mode === 'inclusive'
      ? 0
      : optionalPerUnit * addOnUnits(choice);
  // Savings compare the choices' own prices, which count medication add-ons the same way for every plan.
  const listPrice = (choice: any): number =>
    Math.max(0, (Number(choice.price) || 0) - optionalPart(choice));
  const monthlyBaseline = Math.max(
    0,
    ...choices
      .filter((choice) => choice.billingOptionId == null && months(choice) > 0)
      .map((choice) => listPrice(choice) / months(choice)),
  );
  const hasDefault = choices.some((choice) => choice.isDefault);
  const refillDoses = dosesPerRefill(module);

  return choices.map((choice) => {
    const prepaid = choice.billingOptionId != null;
    const duration = months(choice);
    const total = Math.max(0, amount(choice) - optionalPart(choice));
    // Ivy shows per-month prices in whole dollars, so the price and the savings round on their own and the struck-out
    // price (their sum) stays whole too. Totals that are charged keep their cents.
    const monthlyPrice = duration ? Math.round(total / duration) : total;
    const savings = duration
      ? Math.max(
          0,
          Math.round(monthlyBaseline) -
            Math.round(listPrice(choice) / duration),
        )
      : 0;
    const option = billingOption(choice);
    const renews =
      !prepaid ||
      (option?.effective_renewal_policy ?? option?.renewal_policy) ===
        'auto_renew';
    const tokens = {
      amount: formatMoney(total),
      months: duration,
      days: days(choice),
    };
    const billingLabel = !days(choice)
      ? ''
      : renews
        ? duration === 1
          ? fill(copy.billedMonthlyTemplate, tokens)
          : duration
            ? fill(copy.billedEveryTemplate, tokens)
            : fill(copy.billedEveryDaysTemplate, tokens)
        : fill(
            duration ? copy.prepaidOnceTemplate : copy.prepaidOnceDaysTemplate,
            tokens,
          );

    return {
      key: choice.key,
      variantId: choice.variantId,
      billingOptionId: choice.billingOptionId ?? null,
      name: renamePlan(
        choice.label || module.getVariantLabel?.(choice.variant) || '',
        copy.planNames,
      ),
      amount: total,
      displayPrice: monthlyPrice,
      suffix: duration
        ? copy.perMonthSuffix
        : prepaid
          ? ''
          : copy.perDeliverySuffix,
      billingLabel,
      savings,
      savingsLabel:
        savings > 0
          ? fill(copy.savingsTemplate, { amount: formatMoney(savings) })
          : '',
      // A default billing option wins; otherwise the default variant's per-refill choice is recommended.
      recommended: hasDefault
        ? Boolean(choice.isDefault)
        : !prepaid && Boolean(choice.variant?.is_default),
      addOnUnits: addOnUnits(choice),
      doseLabel: refillDoses ? fill(copy.doseCountTemplate, { doses: refillDoses * addOnUnits(choice) }) : '',
    };
  });
};

// Profile fields first, then any non-empty checkout draft values on top.
const patientContact = (
  module: EnrollmentModule,
): Record<string, string> => {
  const profile = dataObject(
    module.getReferencePatient?.() || module.getStoredPatient?.(),
  );
  const draft = dataObject(module.getCheckoutPatientInfo?.());
  const contact: Record<string, string> = {
    first_name: String(profile.firstName ?? profile.first_name ?? ''),
    last_name: String(profile.lastName ?? profile.last_name ?? ''),
    email: String(profile.email ?? ''),
    phone: String(profile.phone ?? ''),
  };
  for (const key of Object.keys(contact)) {
    if (hasText(draft[key])) contact[key] = draft[key];
  }

  return contact;
};

// The stored login record can lack the phone, so a missing phone also sends the block to the patient's profile.
const hasPatientContact = (
  info: Record<string, any> | null | undefined,
): boolean =>
  hasText(info?.first_name) &&
  hasText(info?.last_name) &&
  hasText(info?.email) &&
  hasText(info?.phone);

interface AddressDraft {
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

const toAddressDraft = (address: any): AddressDraft => ({
  line1: String(address?.line1 ?? ''),
  line2: String(address?.line2 ?? ''),
  city: String(address?.city ?? ''),
  state: String(address?.state ?? ''),
  zip: String(address?.zip ?? ''),
  country: String(address?.country || 'US'),
});

// ============================================================================
// Preferred medication rules
// ============================================================================

// Curly and straight apostrophes, case and spacing differ between the intake's options and the rule text.
const normalizeAnswer = (value: unknown): string =>
  String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// A selectable box stores a string, an array of strings, or an option object with a label or value.
const answerTexts = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(answerTexts);
  if (value && typeof value === 'object') {
    const option = value as Record<string, unknown>;
    return [option.label, option.value].flatMap(answerTexts);
  }
  return hasText(value) ? [normalizeAnswer(value)] : [];
};

// The first rule whose field holds its answer names the medication; a later answer to the same field never wins.
const matchPreferredMedication = (
  rules: { fieldName: string; answer: string; medication: string }[],
  answers: Record<string, unknown>,
): string | null => {
  for (const rule of rules) {
    if (
      answerTexts(answers[rule.fieldName]).includes(
        normalizeAnswer(rule.answer),
      )
    )
      return rule.medication;
  }
  return null;
};

// The drug a medication word points to: keep the current pick when it already matches, otherwise prefer the drug with
// the same formulation as the current pick (Tirzepatide + B Vitamin for Semaglutide + B Vitamin), then the default.
const findPreferredDrug = (
  module: EnrollmentModule,
  medication: string,
): { groupId: any; drug: any; current: boolean } | null => {
  const word = normalizeAnswer(medication);
  if (!word) return null;
  for (const group of module.getDrugGroups?.() ?? []) {
    const drugs: any[] = group.drugs ?? [];
    const matches = drugs.filter((drug) =>
      normalizeAnswer(drug.drug_name).includes(word),
    );
    if (!matches.length) continue;
    const selectedIds: any[] = module.getDrugGroupSelection?.(group.id) ?? [];
    const current = drugs.find((drug) => selectedIds.includes(drug.id));
    if (current && matches.includes(current))
      return { groupId: group.id, drug: current, current: true };
    // Everything after the molecule: " + b vitamin injections".
    const name = normalizeAnswer(current?.drug_name);
    const formulation = name.includes(' ') ? name.slice(name.indexOf(' ')) : '';
    const drug =
      (formulation &&
        matches.find((candidate) =>
          normalizeAnswer(candidate.drug_name).endsWith(formulation),
        )) ||
      matches.find((candidate) => candidate.is_default_option) ||
      matches[0];
    return { groupId: group.id, drug, current: false };
  }
  return null;
};

// The selected medication first, then the others with the same formulation (Tirzepatide + B Vitamin beside
// Semaglutide + B Vitamin), so the patient compares like with like. Every medication when none shares it.
const counterpartDrugs = (drugs: any[], current: any): any[] => {
  const formulation = (drug: any) => {
    const name = normalizeAnswer(drug?.drug_name);
    return name.includes(' ') ? name.slice(name.indexOf(' ')) : '';
  };
  const own = formulation(current);
  const same = own
    ? drugs.filter((drug) => drug.id !== current.id && formulation(drug) === own)
    : [];
  return same.length ? [current, ...same] : drugs;
};

// ============================================================================
// Shared presentation pieces
// ============================================================================

// Every colour comes from the theme. The design's neutrals are tones of the theme's text colour on white,
// which reproduce the approved Figma greys on Ivy's theme. The block root sets Tailwind's --color-gray-*
// variables to those tones, so gray-* classes inside the block are the design's neutrals, and it sets
// the --survey-* variables that core's isolation CSS uses to paint inputs, selects and every `.border`.
// That CSS also repaints text-gray-700 to 900 with --survey-text, so the two darker text greys use
// their own variables.
// The portal's compile of the block's CSS drops some arbitrary colours, gradients and grid templates,
// and the public form serves only the portal's and the merchant's CSS, so anything those lack goes inline.
const neutralVars = (text: string): React.CSSProperties => {
  const tone = (amount: number) => mix(text, amount, 'white');

  return {
    '--survey-border': tone(0.09),
    '--survey-surface': 'white',
    '--survey-text': text,
    '--survey-text-muted': tone(0.32),
    '--color-gray-50': tone(0.02),
    '--color-gray-100': tone(0.08),
    '--color-gray-200': tone(0.09),
    '--color-gray-300': tone(0.13),
    '--color-gray-400': tone(0.32),
    '--color-gray-500': tone(0.52),
    '--color-gray-600': tone(0.7),
    '--color-gray-900': text,
    '--checkout-text-label': tone(0.9),
    '--checkout-text-secondary': tone(0.8),
    // Two outline greys that fall between the gray steps.
    '--checkout-option-border': tone(0.16),
    '--checkout-radio-border': tone(0.26),
  } as React.CSSProperties;
};

const ink = 'var(--color-gray-900)';
const softShadow = (
  shape: string,
  alpha: number,
): React.CSSProperties => ({
  boxShadow: `${shape} ${withAlpha(ink, alpha)}`,
});

const cardClass = 'rounded-[20px] bg-white p-4';
const cardStyle = softShadow('0 1px 3px', 0.04);
// Every checkout title in the question fonts, like the BMI step: 16px, semibold, #1C1C1C.
const headingClass = 'text-base leading-6 font-semibold text-[#1C1C1C]';
// The page title matches the intake's question titles.
const pageTitleClass = 'text-balance text-2xl font-semibold text-[#1C1C1C]';
// Subtitles in the question description grey, like the BMI step. Core's gray-600 is set inline because
// the block root repaints gray-* with the theme's tones, and the served CSS has no class for this grey.
const subtitleStyle: React.CSSProperties = { color: 'oklch(0.446 0.03 256.8)' };
// Long drug names wrap onto even lines rather than leaving the dose alone on the second.
const medicationNameClass =
  'text-balance text-base leading-5 font-medium tracking-[-0.01em] text-gray-900';
const labelClass = 'block text-base';
const labelTone: React.CSSProperties = {
  color: 'var(--checkout-text-label)',
};
const secondaryTone: React.CSSProperties = {
  color: 'var(--checkout-text-secondary)',
};
const stepTitle = (step: number, title: string) => `${step}. ${title}`;
const inputClass =
  'h-12 w-full min-w-0 rounded-xl border bg-white px-4 text-base text-gray-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';
const darkButtonClass =
  'flex h-14 w-full items-center justify-center gap-3 rounded-full px-6 text-lg font-medium text-white transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60';
const darkButtonStyle: React.CSSProperties = {
  backgroundImage: `linear-gradient(180deg, ${mix(ink, 0.91, 'white')}, ${mix(ink, 0.79, 'black')})`,
  ...softShadow('0 4px 12px', 0.12),
};
const tileStyle: React.CSSProperties = {
  backgroundColor: 'var(--color-gray-100)',
};
const optionRadius: React.CSSProperties = { borderRadius: 14 };

// HSL saturation under 0.15 reads as grey, like the secondaries of most built-in themes.
// Colour values stay out of this comment because the portal validator flags any hex literal.
const isNeutral = (color: string): boolean => {
  const hex = expandHex(color);
  if (!hex) return false;
  const [red, green, blue] = [0, 2, 4].map(
    (start) => parseInt(hex.slice(start, start + 2), 16) / 255,
  );
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  if (max === min) return true;
  const lightness = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * lightness - 1)) < 0.15;
};

// The design's brand treatment: a gradient from the theme's secondary to its primary colour (pink to purple on
// Ivy's theme). A grey secondary would wash it out, so then the gradient runs from the primary to a deeper primary.
interface Brand {
  primary: string;
  gradient: string;
  tint: string;
  text: string;
}

const makeBrand = (primary: string, secondary: string): Brand => {
  const neutral = isNeutral(secondary);
  const start = neutral ? primary : secondary;
  const end = neutral ? mix(primary, 0.8, 'black') : primary;

  return {
    primary,
    gradient: `linear-gradient(90deg, ${start}, ${end})`,
    tint: `linear-gradient(90deg, ${withAlpha(start, 0.1)}, ${withAlpha(end, 0.1)})`,
    text: `linear-gradient(90deg, ${mix(start, 0.8, 'black')}, ${mix(end, 0.8, 'black')})`,
  };
};

// A 1px gradient border around an opaque fill, with an optional tint layered on top.
const gradientBorder = (
  brand: Brand,
  fill: string,
  tint?: string,
): React.CSSProperties => ({
  border: '1px solid transparent',
  background: [
    tint ? `${tint} padding-box` : null,
    `linear-gradient(${fill}, ${fill}) padding-box`,
    `${brand.gradient} border-box`,
  ]
    .filter(Boolean)
    .join(', '),
});

const GradientText: React.FC<{
  brand: Brand;
  className?: string;
  children: React.ReactNode;
}> = ({ brand, className, children }) => (
  <span
    className={cn('bg-clip-text text-transparent', className)}
    style={{ backgroundImage: brand.text }}
  >
    {children}
  </span>
);

const AccentDot: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  brand: Brand;
  muted?: boolean;
}> = ({ icon: Icon, brand, muted }) => (
  <span
    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-gray-900"
    style={muted ? mutedDotStyle : { backgroundImage: brand.gradient }}
    aria-hidden="true"
  >
    <Icon className="size-3.5" />
  </span>
);

// Grey until the step is complete. A grey button still takes a tap, so the tap can point at what is missing.
const mutedButtonStyle: React.CSSProperties = {
  backgroundColor: mix(ink, 0.14, 'white'),
  color: mix(ink, 0.45, 'white'),
};
const mutedDotStyle: React.CSSProperties = {
  backgroundColor: mix(ink, 0.24, 'white'),
};

const PrimaryButton: React.FC<{
  children: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  busy?: boolean;
  // Looks unavailable but still takes a tap, so the tap can point at what is missing.
  muted?: boolean;
  brand: Brand;
}> = ({ children, icon, onClick, disabled, busy, muted, brand }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-busy={busy || undefined}
    aria-disabled={muted || undefined}
    className={darkButtonClass}
    style={muted ? mutedButtonStyle : darkButtonStyle}
  >
    {busy ? (
      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
    ) : null}
    <span>{children}</span>
    {busy ? null : <AccentDot icon={icon} brand={brand} muted={muted} />}
  </button>
);

// Pixel sizes go inline because the public form's CSS has no size-20 or size-24.
const TILE_SIZES = { lg: 96, md: 80, sm: 40 } as const;

const MediaTile: React.FC<{
  imageUrl: string | null;
  label: string;
  size?: keyof typeof TILE_SIZES;
  primary: string;
}> = ({ imageUrl, label, size = 'lg', primary }) => {
  const sizeStyle = { width: TILE_SIZES[size], height: TILE_SIZES[size] };
  const radiusClass = size === 'sm' ? 'rounded-lg' : 'rounded-xl';

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={label}
        className={cn('shrink-0 object-cover', radiusClass)}
        style={{ ...tileStyle, ...sizeStyle }}
      />
    );
  }

  // Without a product photo, a large placeholder tile only squeezes the name onto more lines,
  // so the name rows show a small pill beside their first line instead.
  if (size !== 'sm') {
    return (
      <Pill
        className="size-5 shrink-0"
        style={{ color: primary }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={cn('flex shrink-0 items-center justify-center', radiusClass)}
      style={{ ...tileStyle, ...sizeStyle }}
      aria-hidden="true"
    >
      <Pill className="size-4" style={{ color: primary }} />
    </div>
  );
};

// Photo on the left, name and details on the right. When the card is under 264px wide (phones
// under 360px), the details table needs more room than is left beside the photo, so it moves
// under the photo and takes the full width.
const MEDICATION_ROW_CSS = `
.checkout-med-row { container-type: inline-size; }
.checkout-med-grid { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 0.75rem; row-gap: 0.5rem; align-items: start; }
.checkout-med-grid.checkout-med-plain { grid-template-columns: minmax(0, 1fr); }
.checkout-med-photo { grid-row: span 2; }
.checkout-med-details { grid-column: -2 / -1; }
@container (max-width: 263px) {
  .checkout-med-photo { grid-row: auto; }
  .checkout-med-details { grid-column: 1 / -1; }
}
`;

const DetailTable: React.FC<{ rows: [string, string][] }> = ({
  rows,
}) => {
  const visible = rows.filter(([, value]) => hasText(value));
  if (visible.length === 0) return null;

  return (
    <dl
      className="overflow-hidden rounded-xl border bg-white"
      style={{ borderColor: 'var(--color-gray-300)' }}
    >
      {visible.map(([label, value]) => (
        <div
          key={label}
          className="grid border-b border-gray-300 last:border-b-0"
          style={{ gridTemplateColumns: '4rem minmax(0, 1fr)' }}
        >
          <dt className="flex items-center justify-center border-r border-gray-300 px-2 py-2 text-xs leading-[14px] text-gray-600">
            {label}
          </dt>
          <dd
            className="px-2.5 py-2 text-base leading-5 text-gray-900"
            style={{ overflowWrap: 'anywhere' }}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
};

const DrawerToggle: React.FC<{
  label: string;
  open: boolean;
  onClick: () => void;
  disabled?: boolean;
  controls: string;
}> = ({ label, open, onClick, disabled, controls }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-expanded={open}
    aria-controls={controls}
    className="flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-full border bg-white px-2.5 text-base text-gray-900 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
    style={{ flex: '1 1 auto', borderColor: 'var(--color-gray-300)' }}
  >
    <span>{label}</span>
    <ChevronDown
      className={cn(
        'size-3.5 shrink-0 text-gray-600 transition-transform duration-200',
        open && 'rotate-180',
      )}
      aria-hidden="true"
    />
  </button>
);

// The plan cards' radio: an outlined circle, or a filled gradient circle with a check.
const RadioMark: React.FC<{ selected: boolean; brand: Brand }> = ({
  selected,
  brand,
}) =>
  selected ? (
    <span
      className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
      style={{ backgroundImage: brand.gradient }}
      aria-hidden="true"
    >
      <Check className="size-3.5" strokeWidth={3} />
    </span>
  ) : (
    <span
      className="size-6 shrink-0 rounded-full border bg-white"
      style={{ borderColor: 'var(--checkout-radio-border)' }}
      aria-hidden="true"
    />
  );

const ChoiceRow: React.FC<{
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  title: string;
  detail?: string;
  aside?: string;
  imageUrl?: string | null;
  showImage: boolean;
  brand: Brand;
  selectedLabel: string;
}> = ({
  selected,
  onClick,
  disabled,
  title,
  detail,
  aside,
  imageUrl,
  showImage,
  brand,
  selectedLabel,
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    onClick={onClick}
    disabled={disabled}
    className={cn(
      'flex w-full items-center gap-3 p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
      !selected && 'border bg-white',
    )}
    style={{
      ...optionRadius,
      ...(selected
        ? gradientBorder(brand, 'white', brand.tint)
        : { borderColor: 'var(--checkout-option-border)' }),
    }}
  >
    <RadioMark selected={selected} brand={brand} />
    {showImage ? (
      <MediaTile
        imageUrl={imageUrl ?? null}
        label={title}
        size="sm"
        primary={brand.primary}
      />
    ) : null}
    <span className="min-w-0 flex-1">
      <span className="block text-base text-gray-900">{title}</span>
      {detail ? (
        <span className="block text-base text-gray-600">{detail}</span>
      ) : null}
    </span>
    {aside ? (
      <span className="shrink-0 text-base" style={secondaryTone}>
        {aside}
      </span>
    ) : null}
    {selected ? <span className="sr-only">{selectedLabel}</span> : null}
  </button>
);

const InlineMessage: React.FC<{
  tone?: 'error' | 'info' | 'success';
  children: React.ReactNode;
}> = ({ tone = 'info', children }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={cn(
      'flex items-start gap-2 rounded-xl px-4 py-3 text-base',
      tone === 'error' && 'bg-red-50 text-red-800',
      tone === 'info' && 'bg-gray-100',
      tone === 'success' && 'bg-emerald-50 text-emerald-800',
    )}
    style={tone === 'info' ? secondaryTone : undefined}
  >
    {tone === 'success' ? (
      <Check className="mt-1 size-4 shrink-0" aria-hidden="true" />
    ) : (
      <AlertCircle className="mt-1 size-4 shrink-0" aria-hidden="true" />
    )}
    <span>{children}</span>
  </div>
);

// popup: a card in the middle of the screen, 90% of its width. slideup: a sheet that rises from the bottom edge.
type UpsellLook = 'off' | 'popup' | 'slideup';

interface UpsellOffer {
  badge: string;
  title: string;
  description: string;
  imageUrl: string | null;
  name: string;
  price: string;
  // The catalogue name under the price, when the offer goes by a friendlier one ("Anti-Nausea Tablets").
  subtitle: string;
  rows: [string, string][];
  quantity: string;
  addLabel: string;
  declineLabel: string;
}

// The offer a checkout shows once a plan is picked, fixed over the whole screen. Its layout styles go inline: the public
// form serves only the CSS the portal compiled. The portal allows no react-dom, so it renders in place, not in a portal.
const UpsellModal: React.FC<{
  look: Exclude<UpsellLook, 'off'>;
  offer: UpsellOffer;
  brand: Brand;
  primary: string;
  showImage: boolean;
  onAdd: () => void;
  onClose: () => void;
}> = ({ look, offer, brand, primary, showImage, onAdd, onClose }) => {
  // One frame closed, then open, so the sheet slides and the card fades in.
  const [shown, setShown] = useState(false);
  const sheet = look === 'slideup';

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setShown(true));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    // The page behind stays put while the offer is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const panelStyle: React.CSSProperties = sheet
    ? {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        marginInline: 'auto',
        width: '100%',
        maxWidth: 480,
        maxHeight: '92dvh',
        borderRadius: '24px 24px 0 0',
        paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
        transform: shown ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
      }
    : {
        position: 'relative',
        width: '90vw',
        maxWidth: 440,
        maxHeight: '90dvh',
        borderRadius: 24,
        paddingBottom: 24,
        opacity: shown ? 1 : 0,
        transform: shown ? 'scale(1)' : 'scale(0.96)',
        transition: 'opacity 200ms ease-out, transform 200ms ease-out',
      };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'color-mix(in srgb, black 35%, transparent)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        opacity: shown ? 1 : 0,
        transition: 'opacity 200ms ease-out',
      }}
      // A tap outside the offer closes it.
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={offer.title}
        onClick={(event) => event.stopPropagation()}
        style={{
          ...panelStyle,
          overflowY: 'auto',
          paddingTop: 20,
          paddingInline: 20,
          // White at the top, the brand's soft wash towards the buttons, as in the design.
          backgroundColor: 'white',
          backgroundImage: `linear-gradient(180deg, white 35%, transparent), ${brand.tint}`,
          ...softShadow('0 12px 40px', 0.18),
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex items-center justify-center rounded-full text-gray-900"
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            width: 32,
            height: 32,
            backgroundColor: 'var(--color-gray-100)',
          }}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
        <div className="space-y-4 text-center">
          {hasText(offer.badge) ? (
            <span
              className="inline-block rounded-md px-3 py-1 text-xs font-medium uppercase text-white"
              style={{
                backgroundImage: brand.gradient,
                letterSpacing: '0.02em',
              }}
            >
              {offer.badge}
            </span>
          ) : null}
          <h2
            className="text-balance text-2xl leading-[28px] font-normal tracking-[-0.02em] text-gray-900"
            style={{ paddingInline: 16 }}
          >
            {offer.title}
          </h2>
          {hasText(offer.description) ? (
            <p className="text-base" style={secondaryTone}>
              {offer.description}
            </p>
          ) : null}
          {showImage && offer.imageUrl ? (
            <div className="flex justify-center">
              <MediaTile
                imageUrl={offer.imageUrl}
                label={offer.name}
                primary={primary}
              />
            </div>
          ) : null}
          <div className="space-y-1">
            <p className="text-xl text-gray-900">{offer.name}</p>
            {hasText(offer.price) ? (
              <p className="text-base text-gray-900">{offer.price}</p>
            ) : null}
            {hasText(offer.subtitle) ? (
              <p className="text-base" style={secondaryTone}>
                ({offer.subtitle})
              </p>
            ) : null}
          </div>
          <div className="text-left">
            <DetailTable rows={offer.rows} />
          </div>
          {hasText(offer.quantity) ? (
            <p className="flex h-11 items-center gap-2 rounded-xl border bg-white px-4 text-base text-gray-900">
              {offer.quantity}
            </p>
          ) : null}
          <button
            type="button"
            onClick={onAdd}
            className={darkButtonClass}
            style={darkButtonStyle}
          >
            <span>{offer.addLabel}</span>
            <AccentDot icon={Plus} brand={brand} />
          </button>
          {hasText(offer.declineLabel) ? (
            <button
              type="button"
              onClick={onClose}
              className="flex h-14 w-full items-center justify-center rounded-full border bg-white px-6 text-lg font-medium text-gray-900"
              style={{ borderColor: 'var(--color-gray-300)' }}
            >
              {offer.declineLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

// Two columns need a desktop viewport and enough room inside the form container.
const WIDE_VIEWPORT_QUERY = '(min-width: 992px)';
const WIDE_BLOCK_MIN_WIDTH = 720;
// Core pads the form 24-32px on each side; anything wider is a layout this block should not reach over.
const MAX_EDGE_BLEED = 48;

// ============================================================================
// Renderer
// ============================================================================

interface MedicationItem {
  multi?: boolean;
  key: string;
  group: any | null;
  drug: any;
  phaseId: string | null;
  // False for an optional group with nothing chosen yet: the card offers its drugs but nothing is ordered.
  selected: boolean;
}

type CheckoutStep = 'single' | 'selection' | 'shipping' | 'payment';

interface CheckoutRendererProps extends BlockRendererProps {
  // single: the whole checkout on one page. shipping and payment: the pages of the two-page checkout. selection: the
  // first page of the three-page checkout (medication, plan and add-ons), before shipping and payment.
  step?: CheckoutStep;
  // basic: the Bask-style page, one column at every width, no order summary card, the discount field open and a
  // floating Complete My Order. It follows the Shipping page, so it shows the address only when it is missing.
  look?: 'standard' | 'basic';
}

// An add-on's count and unit ("15 tablets"), or nothing when the plan gives no count.
const addOnQuantity = (drug: any): string =>
  drug.quantity != null && drug.quantity !== ''
    ? [
        // Plans store counts as decimals ("15.00"); a whole count reads as "15".
        Number.isFinite(Number(drug.quantity))
          ? String(Number(drug.quantity))
          : drug.quantity,
        drug.quantity_unit,
      ]
        .filter((part) => part != null && part !== '')
        .join(' ')
    : '';

// The first block of a type anywhere in the form.
const findBlock = (node: any, type: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (node.type === type) return node;
  for (const item of node.items ?? []) {
    const found = findBlock(item, type);
    if (found) return found;
  }
  return null;
};

// One order at a time across the two pages: Back and forward remount the Payment block, and a fresh mount must not
// start a second submit while the first is still checking the session.
const orderInFlight = { current: false };
// A card confirmation in flight. Back stays usable meanwhile, so a page mounted during it must not change the order the
// card is being confirmed for.
const paymentInFlight = { current: false };

// What the two-page checkout keeps between its pages for one plan and patient. `pickedFor` and `preferredFor` hold the
// intake answers the patient chose a medication under, or a preferred medication was applied for, so a remount
// undoes neither and new answers apply again. `notice` is the message that applying left, and `coupon` the prepaid
// code, which otherwise lives only in the Payment page's state. `load` marks the page load that wrote the medication
// fields: a reload starts the order from the plan's default medication again, so they no longer hold after one.
// `planPicked` marks that the patient chose a delivery plan on this page load; until then no plan shows as chosen.
interface CheckoutMemory {
  patient?: string;
  load?: string;
  pickedFor?: string;
  planPicked?: boolean;
  // The upsell offer shows once per visit, across the pages of a multi-page checkout.
  upsellShown?: boolean;
  preferredFor?: string;
  notice?: { status: 'applied' | 'kept' | 'none'; drugs: string };
  coupon?: string;
}

const memoryKey = (module: EnrollmentModule): string =>
  `uniloop-checkout:${module?.slug ?? dataObject(module?.plan).id ?? ''}`;

const memoryPatient = (module: EnrollmentModule): string | undefined => {
  const id = dataObject(module?.getStoredPatient?.()).id;
  return id == null ? undefined : String(id);
};

// Both checkout blocks share it, and it changes only when the page reloads.
const pageLoad = (): string => String(window.performance?.timeOrigin ?? '');

// The memory belongs to one patient: once the stored patient differs, it reads as empty. Medication fields from an
// earlier page load read as empty too.
const readMemory = (module: EnrollmentModule): CheckoutMemory => {
  try {
    const stored: CheckoutMemory = dataObject(
      JSON.parse(window.sessionStorage.getItem(memoryKey(module)) ?? '{}'),
    );
    const patient = memoryPatient(module);
    if (patient && stored.patient && stored.patient !== patient) return {};
    if (stored.load === pageLoad()) return stored;
    const { pickedFor, preferredFor, notice, planPicked, ...kept } = stored;
    return kept;
  } catch {
    return {};
  }
};

// The patient's own medication or dose pick, kept for the enrollment across page loads, so the recommendation never
// replaces it. It belongs to one patient, like the checkout memory.
const medicationPickKey = (module: EnrollmentModule): string =>
  `uniloop-medication-picked:${module?.slug ?? dataObject(module?.plan).id ?? ''}`;

const medicationPicked = (module: EnrollmentModule): boolean => {
  try {
    const stored = window.localStorage.getItem(medicationPickKey(module));
    const patient = memoryPatient(module);
    return (
      Boolean(stored) && (!patient || stored === '*' || stored === patient)
    );
  } catch {
    return false;
  }
};

const markMedicationPicked = (module: EnrollmentModule) => {
  try {
    window.localStorage.setItem(
      medicationPickKey(module),
      memoryPatient(module) ?? '*',
    );
  } catch {
    // Without storage the pick still holds until the page reloads.
  }
};

// Brings a part of the checkout into view; with reduced motion it jumps there.
const bringIntoView = (
  element: Element | null | undefined,
  block: ScrollLogicalPosition = 'start',
) =>
  element?.scrollIntoView({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth',
    block,
  });

const clearMemory = (module: EnrollmentModule) => {
  try {
    window.sessionStorage.removeItem(memoryKey(module));
  } catch {
    // Nothing was stored.
  }
};

// Releases a prepaid checkout and drops it from the draft, so no later page brings back a cancelled checkout.
const releaseCheckout = (module: EnrollmentModule, held: BillingPurchase) => {
  const draft = module.getCheckoutData?.();
  if (draft?.billingCheckoutUuid === held.checkout_uuid)
    module.setCheckoutData?.({
      ...draft,
      billingCheckoutUuid: undefined,
      billingQuote: undefined,
      billingTermsAccepted: false,
    });
  const token = getAuthToken(module);
  if (token)
    Promise.resolve(
      module.cancelBillingCheckout?.(token, held.checkout_uuid),
    ).catch(() => {});
};

const writeMemory = (module: EnrollmentModule, next: CheckoutMemory) => {
  try {
    window.sessionStorage.setItem(
      memoryKey(module),
      JSON.stringify({
        ...readMemory(module),
        ...next,
        patient: memoryPatient(module) ?? readMemory(module).patient,
        load: pageLoad(),
      }),
    );
  } catch {
    // Without storage the page still works; a remount may then apply the preferred medication again.
  }
};

const CheckoutRenderer = forwardRef<
  HTMLDivElement,
  CheckoutRendererProps
>((props, ref) => {
  const { block, value, onChange, error, disabled, theme: themeProp } = props;
  const step = props.step ?? 'single';
  // The Your plan and Payment blocks take the basic look from their `look` setting, for a Bask-style multi-page flow.
  const basic = props.look === 'basic' || block?.look === 'basic';
  const survey = useSurveyForm();
  // Stripe's success callback can run a render-old closure; page moves read the form as it is now.
  const surveyRef = useRef(survey);
  surveyRef.current = survey;
  // The EMR enrollment utils (block preview and EMR enrollment) add prepaid quotes and the preferred-drug lookup.
  // Public form links still pass only the older enrollment module.
  const utils = survey.customData?.emrEnrollmentUtils as
    | EnrollmentModule
    | undefined;
  const module = (utils ?? survey.customData?.enrollmentModule) as
    | EnrollmentModule
    | undefined;
  const theme = themeProp ?? survey.theme ?? themes.default;
  const primary = theme.colors?.primary || themes.default.colors.primary;
  const textColor = theme.colors?.text || themes.default.colors.text;
  const brand = makeBrand(primary, theme.colors?.secondary || primary);
  const copy = readCopy(block);
  const benefits = readBenefits(block);
  // The payment disclaimer leads the lines under Complete My Order; each form can add its own after it.
  const footnotes = [copy.paymentDisclaimer, ...readDisclaimers(block)].filter(
    hasText,
  );
  const showImages = block.showDrugImages ?? true;
  const optionPriceDisplay: string = block.optionPriceDisplay ?? 'off';
  const showDoseOptions = block.showTitrationOptions ?? true;
  const counterpartOptionsOnly = block.counterpartOptionsOnly ?? false;
  const upsellLook: UpsellLook =
    block.upsellModal === 'popup' || block.upsellModal === 'slideup'
      ? block.upsellModal
      : 'off';
  const fieldName = block.fieldName || CHECKOUT_FIELD_NAME;
  const stepMode = step !== 'single';
  // The pages before Payment hold no order of their own: they read it from Payment's field and never quote.
  const beforePayment = step === 'selection' || step === 'shipping';
  const stepCopy = readStepCopy(block);
  const preferredRules = stepMode ? readPreferredMedicationRules(block) : [];
  const isEmr = Boolean(module?.isEmr);
  const authToken = getAuthToken(module);

  const [, setRenderKey] = useState(0);
  const refresh = useCallback(() => setRenderKey((key) => key + 1), []);

  // Layout: measure the form container because it is narrower than the viewport.
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [wide, setWide] = useState(false);
  // On phones the design runs edge to edge with 16px margins, so the block widens over the host's side padding.
  const [edge, setEdge] = useState(0);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  useEffect(() => {
    const element = rootRef.current;
    if (!element || typeof window === 'undefined') return;
    const query = window.matchMedia?.(WIDE_VIEWPORT_QUERY);
    const measure = () => {
      // The parent's box ignores the block's own negative margins, so measuring it never feeds back.
      const container = (
        element.parentElement ?? element
      ).getBoundingClientRect();
      const nextWide =
        Boolean(query?.matches) && container.width >= WIDE_BLOCK_MIN_WIDTH;
      const gapLeft = container.left;
      const gapRight = document.documentElement.clientWidth - container.right;
      // Only widen when the block is centred in plain page padding, never inside a side pane such as builder Preview.
      const centred =
        gapLeft > 0 &&
        gapLeft <= MAX_EDGE_BLEED &&
        Math.abs(gapLeft - gapRight) <= 2;
      setWide(nextWide);
      setEdge(!nextWide && centred ? Math.round(gapLeft) : 0);
    };
    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(element);
    query?.addEventListener?.('change', measure);
    // A host that slides in (the portal's Preview sheet) moves the block without resizing it, so measure again once it settles.
    const settle = (event: Event) => {
      if (event.target instanceof Node && event.target.contains(element)) {
        measure();
      }
    };
    document.addEventListener('animationend', settle, true);
    document.addEventListener('transitionend', settle, true);
    return () => {
      observer?.disconnect();
      query?.removeEventListener?.('change', measure);
      document.removeEventListener('animationend', settle, true);
      document.removeEventListener('transitionend', settle, true);
    };
  }, []);

  const [summaryOpen, setSummaryOpen] = useState(false);
  // On phones the open summary closes on a tap anywhere outside it: the page's gutters, header and everything below.
  // The backdrop only covers this block. composedPath sees through the form's isolated root.
  const summaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!summaryOpen) return;
    const close = (event: PointerEvent) => {
      const summary = summaryRef.current;
      if (summary && !event.composedPath().includes(summary)) setSummaryOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [summaryOpen]);
  const [discountOpen, setDiscountOpen] = useState(basic);
  const [hoveredAddOn, setHoveredAddOn] = useState<string | null>(null);
  // The add-on the upsell offer is showing, while it is open.
  const [upsellDrugId, setUpsellDrugId] = useState<string | null>(null);
  // The pages of a multi-page checkout share the plan pick through the checkout memory.
  const [planPicked, setPlanPicked] = useState(() =>
    Boolean(module && readMemory(module).planPicked),
  );
  // The in-page Complete My Order is on screen, so the floating one hides.
  const [completeInView, setCompleteInView] = useState(true);
  const [completeNode, setCompleteNode] = useState<HTMLDivElement | null>(
    null,
  );
  // Single-page and payment pages end with Complete My Order; the basic look is a payment page. Your plan and Shipping
  // float their Continue button the same way.
  const continuing = step === 'selection' || step === 'shipping';
  const floating =
    (step === 'single' || step === 'payment' || continuing) &&
    block.floatingCompleteButton !== false;
  const [barBox, setBarBox] = useState<{ left: number; width: number } | null>(
    null,
  );
  useEffect(() => {
    if (!floating || !completeNode || typeof IntersectionObserver === 'undefined')
      return;
    const place = () => {
      const box = completeNode.getBoundingClientRect();
      setBarBox({ left: box.left, width: box.width });
    };
    const observer = new IntersectionObserver(([entry]) => {
      setCompleteInView(entry.isIntersecting);
      place();
    });
    observer.observe(completeNode);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [floating, completeNode]);
  const [openDrawer, setOpenDrawer] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const couponBusyRef = useRef(false);
  const [actionError, setActionError] = useState('');
  const [pending, setPending] = useState(false);
  const [submitStalled, setSubmitStalled] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  // The last card error from Stripe; the next-step hint shows only while that error is the one on screen.
  const [cardError, setCardError] = useState('');
  // The platform's card form shows its own box for a declined card. When that box already carries the card error,
  // repeating it under the form is noise, so the banner below the card form is left out.
  const [cardErrorShownAbove, setCardErrorShownAbove] = useState(false);
  const barShown = floating && !completeInView && !orderSubmitted;
  // Intercom's chat bubble sits in the bottom-right corner, over the bar's button, so it moves above the bar while the
  // bar shows. Intercom's own vertical_padding reaches only its full messenger, not the launcher drawn first.
  useEffect(() => {
    if (!barShown) return;
    const style = document.createElement('style');
    style.textContent =
      '.intercom-lightweight-app-launcher, .intercom-launcher-frame { bottom: calc(96px + env(safe-area-inset-bottom, 0px)) !important; }';
    document.head.appendChild(style);
    return () => style.remove();
  }, [barShown]);
  const busy = useRef(false);
  const pendingPayment = useRef(false);
  // Complete My Order asked to finish the order once the card is confirmed. Kept apart from pendingPayment: with a saved
  // card the payment form reports processing done before its own success callback runs.
  const continueAfterPayment = useRef(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const checkoutRef = useRef<HTMLElement | null>(null);
  const paymentRef = useRef<HTMLDivElement | null>(null);
  // Look for the card error in the card form once it has rendered its own box. Once found it stays found for that
  // error, so the banner doesn't come back with a stale message when the patient opens a new card.
  useEffect(() => {
    setCardErrorShownAbove(false);
    if (!cardError) return;
    const key = cardError.replace(/\s+/g, ' ').trim().slice(0, 40).toLowerCase();
    const check = () => {
      const text = (paymentRef.current?.innerText ?? '').replace(/\s+/g, ' ').toLowerCase();
      if (key && text.includes(key)) setCardErrorShownAbove(true);
    };
    check();
    const timer = window.setTimeout(check, 300);
    return () => window.clearTimeout(timer);
  }, [cardError]);
  const shippingRef = useRef<HTMLDivElement | null>(null);
  const planRef = useRef<HTMLDivElement | null>(null);
  const addOnRef = useRef<HTMLDivElement | null>(null);
  const continueRef = useRef<HTMLDivElement | null>(null);
  // The card holds Complete My Order back only once the payment form reports it through onCompleteChange; a host
  // payment form without that callback never reports, and the card form itself says what is missing on submit.
  const [cardIncomplete, setCardIncomplete] = useState(false);
  const valueRef = useRef<unknown>(value);
  valueRef.current = value;
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Prepaid plans: the quote stays in component state and reaches the checkout draft only with the payment, because
  // the module tracks every draft write as a checkout start.
  const prepaidEnabled = isEmr && supportsPrepaid(module);
  const [quoted, setQuoted] = useState<BillingPurchase | null>(() => {
    const draft = prepaidEnabled ? module?.getCheckoutData?.() : null;
    return draft?.billingCheckoutUuid && draft.billingQuote
      ? { checkout_uuid: draft.billingCheckoutUuid, quote: draft.billingQuote }
      : null;
  });
  const purchaseRef = useRef(quoted);
  const [prepaidCoupon, setPrepaidCoupon] = useState(() => {
    const draft = prepaidEnabled ? module?.getCheckoutData?.() : null;
    if (draft?.billingQuote) return String(draft.couponCode ?? '');
    return step === 'payment' && prepaidEnabled
      ? String(readMemory(module).coupon ?? '')
      : '';
  });
  useEffect(() => {
    if (step === 'payment' && module)
      writeMemory(module, { coupon: prepaidCoupon });
  }, [step, module, prepaidCoupon]);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteRefresh, setQuoteRefresh] = useState(0);
  const billingOptionId = prepaidEnabled
    ? selectedBillingOptionId(module)
    : null;
  const quoteSelection = prepaidEnabled
    ? module.getEmrCheckoutSelectionState?.()
    : null;
  const quoteContext = JSON.stringify({
    plan: module?.plan?.id ?? null,
    variant: quoteSelection?.variantId ?? null,
    drugs: quoteSelection?.drugSelection ?? null,
    option: billingOptionId,
    coupon: prepaidCoupon,
  });
  // The context of the last accepted quote: a quote counts only while the selection still matches it.
  const quoteContextRef = useRef(quoteContext);
  const purchase =
    quoted && quoteContextRef.current === quoteContext ? quoted : null;
  const prepaid: PrepaidState = { purchase };

  // The pages before Payment have no value of their own, so they read the order from the Payment page's field: once
  // paid, nothing on them may change the price or the medication either.
  const paymentFieldName = useMemo(() => {
    if (!beforePayment) return CHECKOUT_FIELD_NAME;
    const root = survey.surveyData?.rootNode;
    const payment =
      findBlock(root, 'checkoutPayment') ?? findBlock(root, 'basicCheckout');
    return payment ? payment.fieldName || CHECKOUT_FIELD_NAME : CHECKOUT_FIELD_NAME;
  }, [beforePayment, survey.surveyData?.rootNode]);
  const hasSelectionPage = useMemo(
    () => Boolean(findBlock(survey.surveyData?.rootNode, 'checkoutSelection')),
    [survey.surveyData?.rootNode],
  );
  // On a multi-page checkout the next button sits right under the add-ons, so the skip link only shows on one page.
  const onePage = useMemo(
    () =>
      step !== 'selection' &&
      step !== 'shipping' &&
      !hasSelectionPage &&
      !findBlock(survey.surveyData?.rootNode, 'checkoutShipping'),
    [step, hasSelectionPage, survey.surveyData?.rootNode],
  );
  // In the three-page checkout the choices sit on their own page, so Payment leaves them out.
  const choicesShown =
    step !== 'shipping' && (step !== 'payment' || !hasSelectionPage);
  // The preferred medication is applied where the patient first sees the order: Your plan when the form has it, so the
  // medication never changes on a page that shows no choices.
  const preselects = step === 'selection' || !hasSelectionPage;
  const shippingOrder = dataObject(
    beforePayment ? survey.values?.[paymentFieldName] : null,
  );
  const paymentComplete =
    beforePayment
      ? shippingOrder.complete === true &&
        hasText(shippingOrder.paymentMethodId) &&
        shippingOrder.paymentMethodId ===
          module?.getCheckoutData?.()?.stripePaymentMethodId
      : isPaymentComplete(value, module, purchase);
  // A coupon request in flight changes the price, so it blocks payment and selection like a pending payment.
  const locked =
    pending || couponBusy || survey.isSubmitting || Boolean(disabled);
  // After payment, price-affecting choices freeze so the saved card or hold always matches the submitted order.
  const selectionLocked = locked || paymentComplete;

  const emit = useCallback(
    (next: Record<string, unknown>) => {
      valueRef.current = next;
      onChange?.(next);
    },
    [onChange],
  );

  // Counts the patient's own selection changes, so a late medication recommendation never overrides them.
  const manualChanges = useRef(0);

  // Every selection change invalidates any applied coupon and clears the last order error, which was about the old
  // selection, then re-renders from module state.
  const answersKeyRef = useRef('');
  const update = (write: () => void, unchanged = false, pick = false) => {
    if (!module || selectionLocked || unchanged || paymentInFlight.current)
      return;
    manualChanges.current += 1;
    if (pick) {
      markMedicationPicked(module);
      setPreferred({ status: 'idle', drugs: '' });
    }
    if (stepMode && choicesShown && pick)
      writeMemory(module, { pickedFor: answersKeyRef.current });
    // Payment reads its prepaid code back from memory, and that code was for the old selection.
    if (beforePayment) writeMemory(module, { coupon: '' });
    write();
    invalidateCoupon(module);
    setPrepaidCoupon('');
    setActionError('');
    refresh();
  };

  // Quote the selected prepaid plan for the current medications and coupon, releasing the previous checkout first.
  const quoteVariantId: string | null = quoteSelection?.variantId ?? null;
  useEffect(() => {
    if (!module || !prepaidEnabled || beforePayment) return;
    if (billingOptionId == null) {
      const stale = purchaseRef.current;
      purchaseRef.current = null;
      if (stale && authToken)
        module
          .cancelBillingCheckout(authToken, stale.checkout_uuid)
          .catch(() => {});
      setQuoted(null);
      setQuoteError('');
      setQuoteBusy(false);
      return;
    }
    if (!authToken || !module.merchant?.id || !quoteVariantId) return;
    let cancelled = false;
    const controller = new AbortController();
    const changed =
      quoteContextRef.current !== quoteContext || quoteRefresh > 0;
    setQuoteBusy(true);
    setQuoteError('');
    const previous = purchaseRef.current;
    const release =
      changed && previous
        ? module
            .cancelBillingCheckout(authToken, previous.checkout_uuid)
            .then(() => {
              // The released checkout is never reused, even if this request is superseded.
              if (purchaseRef.current === previous) purchaseRef.current = null;
              setQuoted((shown) => (shown === previous ? null : shown));
            })
        : Promise.resolve();
    release
      .then(() =>
        module.quoteBillingOption(
          authToken,
          prepaidCoupon || null,
          controller.signal,
        ),
      )
      .then((next: BillingPurchase) => {
        const current = purchaseRef.current;
        // On the two pages every Payment mount quotes again, so a quote that ends up unused is released.
        const unused = () =>
          stepMode &&
          current?.checkout_uuid !== next.checkout_uuid &&
          releaseCheckout(module, next);
        if (cancelled) {
          unused();
          return;
        }
        // An unchanged quote keeps its checkout, so a completed payment stays valid.
        const keep =
          !changed &&
          current !== null &&
          current.quote?.hash === next.quote?.hash &&
          quoteIsLive(current.quote);
        // Back and forward quote again on every Payment page, so the two pages release the checkout a new quote replaces.
        if (
          stepMode &&
          !keep &&
          current &&
          current.checkout_uuid !== next.checkout_uuid
        )
          releaseCheckout(module, current);
        if (keep) unused();
        purchaseRef.current = keep ? current : next;
        quoteContextRef.current = quoteContext;
        setQuoted(purchaseRef.current);
      })
      .catch((caught: unknown) => {
        if (
          cancelled ||
          (caught instanceof Error && caught.name === 'AbortError')
        )
          return;
        const message = caught instanceof Error ? caught.message : '';
        setQuoted(null);
        // A rejected coupon moves to the coupon field and the plan is quoted again without it.
        if (prepaidCoupon) {
          setCouponError(message);
          setPrepaidCoupon('');
        } else {
          setQuoteError(message);
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteBusy(false);
      });
    return () => {
      cancelled = true;
      if (!stepMode) controller.abort();
    };
  }, [
    module,
    prepaidEnabled,
    billingOptionId,
    authToken,
    quoteVariantId,
    quoteContext,
    quoteRefresh,
    prepaidCoupon,
    step,
    stepMode,
  ]);

  // Back from Payment releases an unpaid prepaid checkout, so nothing stays held while the patient is on Shipping.
  // Payment quotes again when it mounts.
  const moduleRef = useRef(module);
  moduleRef.current = module;
  useEffect(
    () => () => {
      if (step !== 'payment') return;
      const held = purchaseRef.current;
      const current = moduleRef.current;
      if (
        !held ||
        !current ||
        pendingPayment.current ||
        busy.current ||
        orderInFlight.current ||
        isPaymentComplete(valueRef.current, current, held)
      )
        return;
      purchaseRef.current = null;
      releaseCheckout(current, held);
    },
    [step],
  );

  // Preferred medication: resolved from the intake answers after a short pause, and applied only when the patient
  // has not changed the selection while it loaded.
  const [preferred, setPreferred] = useState<{
    status: 'idle' | 'loading' | 'applied' | 'kept' | 'none' | 'unavailable';
    drugs: string;
  }>({ status: 'idle', drugs: '' });
  // In the two-page checkout both pages preselect, so Shipping's order summary already shows the preferred medication.
  const preferredKey =
    utils &&
    typeof utils.buildPreferredDrugFormResponses === 'function'
      ? JSON.stringify(utils.buildPreferredDrugFormResponses() ?? [])
      : '[]';
  const preferredVariantId: string | null =
    utils?.getSelectedEmrVariantId?.() ?? null;
  // Preferred medication rules: when UniEMR's lookup names nothing, the block's own rules read the intake answers.
  const resolverApplies = Boolean(
    utils &&
    typeof utils.resolvePreferredDrugs === 'function' &&
    preferredKey !== '[]',
  );
  const intakeAnswers = (): Record<string, unknown> => {
    const answers: Record<string, unknown> = {};
    const completed = dataObject(survey.customData?.completedFormResponses);
    for (const form of Object.values(completed))
      Object.assign(answers, dataObject(form));
    // The same responses preferredKey holds, without walking the forms again.
    const responses: any[] = JSON.parse(preferredKey);
    for (const response of responses)
      Object.assign(answers, dataObject(response?.form_data));
    return answers;
  };
  // Only the multi-page checkout preselects from these rules, so only its pages read the answers on every render.
  const rulesAnswers =
    stepMode && preferredRules.length ? intakeAnswers() : {};
  const rulesKey = `rules:${JSON.stringify(
    preferredRules.map((rule) => rulesAnswers[rule.fieldName] ?? null),
  )}`;
  // The intake answers both preselects work from: a pick or a preselect holds until these change. The checkout's own
  // answer is left out, since it changes with every payment and says nothing about the medication. Both pages leave
  // out the same field names, so a preselect or pick made on one page holds on the other. A form left with no answers
  // is dropped too: the checkout form's own entry appears only once it holds a value.
  const intakeKey = (): string =>
    JSON.stringify(
      (JSON.parse(preferredKey) as any[]).flatMap((response) => {
        const answers = { ...dataObject(response?.form_data) };
        delete answers[CHECKOUT_FIELD_NAME];
        delete answers[fieldName];
        delete answers[paymentFieldName];
        return Object.keys(answers).length
          ? [{ ...dataObject(response), form_data: answers }]
          : [];
      }),
    );
  const answersKey = stepMode ? `${intakeKey()}|${rulesKey}` : '';
  answersKeyRef.current = answersKey;
  useEffect(() => {
    if (
      !utils ||
      !preselects ||
      disabled ||
      paymentComplete ||
      preferredKey === '[]' ||
      typeof utils.resolvePreferredDrugs !== 'function' ||
      medicationPicked(module)
    )
      return;
    if (stepMode) {
      const memory = readMemory(module);
      if (memory.pickedFor === answersKey) return;
      if (memory.preferredFor === answersKey) {
        if (memory.notice) setPreferred(memory.notice);
        return;
      }
    }
    let cancelled = false;
    const changesAtStart = manualChanges.current;
    const timer = window.setTimeout(async () => {
      setPreferred({ status: 'loading', drugs: '' });
      try {
        const resolution = await utils.resolvePreferredDrugs();
        if (cancelled) return;
        const applied: any[] =
          manualChanges.current === changesAtStart &&
          !medicationPicked(module)
            ? (utils.applyPreferredDrugResolution() ?? [])
            : [];
        const drugs = [
          ...new Set(
            applied.map(
              (item) =>
                `${item.drugName}${item.phaseLabel ? ` (${item.phaseLabel})` : ''}`,
            ),
          ),
        ].join(', ');
        const found = (resolution?.form_results ?? []).some(
          (result: any) => result?.preferred_drugs?.length > 0,
        );
        const notice = {
          status: applied.length ? 'applied' : found ? 'kept' : 'none',
          drugs,
        } as const;
        setPreferred(notice);
        if (stepMode && (applied.length || found))
          writeMemory(module, { preferredFor: answersKey, notice });
        if (applied.length) {
          invalidateCoupon(utils);
          setPrepaidCoupon('');
          refresh();
        }
      } catch {
        if (!cancelled) setPreferred({ status: 'unavailable', drugs: '' });
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    utils,
    preselects,
    preferredKey,
    preferredVariantId,
    disabled,
    paymentComplete,
    refresh,
    stepMode,
    step,
    module,
    answersKey,
  ]);

  useEffect(() => {
    if (
      !stepMode ||
      !preselects ||
      !module ||
      !isEmr ||
      disabled ||
      paymentComplete ||
      preferredRules.length === 0
    )
      return;
    // Wait for the lookup, and leave the selection to it when it found a preference.
    if (
      resolverApplies &&
      preferred.status !== 'none' &&
      preferred.status !== 'unavailable'
    )
      return;
    const memory = readMemory(module);
    if (memory.pickedFor === answersKey) return;
    if (memory.preferredFor === answersKey) {
      if (memory.notice) setPreferred(memory.notice);
      return;
    }
    const medication = matchPreferredMedication(
      preferredRules,
      intakeAnswers(),
    );
    const target = medication ? findPreferredDrug(module, medication) : null;
    if (!target) {
      writeMemory(module, {
        preferredFor: answersKey,
        notice: { status: 'none', drugs: '' },
      });
      return;
    }
    if (!target.current) {
      module.setDrugGroupSelection(target.groupId, [target.drug.id]);
      invalidateCoupon(module);
      setPrepaidCoupon('');
    }
    const notice = {
      status: 'applied',
      drugs: String(target.drug.drug_name),
    } as const;
    writeMemory(module, { preferredFor: answersKey, notice });
    setPreferred(notice);
    refresh();
    // intakeAnswers reads the same answers answersKey is built from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    step,
    preselects,
    module,
    isEmr,
    disabled,
    paymentComplete,
    answersKey,
    resolverApplies,
    preferred.status,
    refresh,
  ]);

  // Default selections: keep anything chosen earlier in the intake.
  useEffect(() => {
    if (!isEmr || !module) return;
    let changed = false;
    const variants: any[] = module.getVariants?.() ?? [];
    if (variants.length > 0 && !module.getSelectedEmrVariantId?.()) {
      module.setSelectedEmrVariantId(
        module.getDefaultVariant?.()?.id ?? variants[0].id,
      );
      changed = true;
    }
    for (const group of module.getDrugGroups?.() ?? []) {
      // A required "pick any" group (Wolverine Stack: BPC-157 + TB-500) orders all its drugs, even when the enrollment
      // has already picked one of them for it.
      if (
        group.is_required &&
        group.selection_type === 'multi' &&
        group.drugs?.length
      ) {
        const picked: any[] = module.getDrugGroupSelection(group.id) ?? [];
        if (group.drugs.some((drug: any) => !picked.includes(drug.id))) {
          module.setDrugGroupSelection(
            group.id,
            group.drugs.map((drug: any) => drug.id),
          );
          changed = true;
        }
        continue;
      }
      if (
        !group.is_required ||
        !group.drugs?.length ||
        module.getDrugGroupSelection(group.id)?.length
      )
        continue;
      const defaultDrug =
        group.drugs.find((drug: any) => drug.is_default_option) ??
        group.drugs[0];
      module.setDrugGroupSelection(group.id, [defaultDrug.id]);
      changed = true;
    }
    if (changed) {
      invalidateCoupon(module);
      refresh();
    }
  }, [isEmr, module, refresh]);

  // Patient contact: only for a verified session, and never read from survey values.
  const syncPatientInfo = useCallback(
    (profile?: unknown) => {
      if (!module || !getAuthToken(module)) return;
      const current = dataObject(module.getCheckoutPatientInfo?.());
      if (hasPatientContact(current)) return;
      const next = patientContact(module);
      const fetched = dataObject(profile);
      for (const key of ['first_name', 'last_name', 'email', 'phone']) {
        if (!hasText(next[key]) && hasText(fetched[key]))
          next[key] = fetched[key];
      }
      if (!Object.values(next).some(hasText)) return;
      if (Object.keys(next).every((key) => (current[key] ?? '') === next[key]))
        return;
      if ((current.email ?? '') !== next.email) invalidateCoupon(module);
      module.setCheckoutPatientInfo(next);
      refresh();
    },
    [module, refresh],
  );
  useEffect(() => {
    if (!module || !authToken) return;
    syncPatientInfo();
    if (
      hasPatientContact(module.getCheckoutPatientInfo?.()) ||
      typeof module.fetchPatientInfo !== 'function'
    )
      return;
    let active = true;
    module
      .fetchPatientInfo(authToken)
      .then((patient: unknown) => {
        if (active) syncPatientInfo(patient);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [module, authToken, syncPatientInfo]);

  // Saved addresses: fetched for the verified token owner only; stale responses are dropped.
  const [addressResource, setAddressResource] = useState<{
    owner: string | null;
    items: any[];
    loading: boolean;
  }>({
    owner: null,
    items: [],
    loading: false,
  });
  useEffect(() => {
    let active = true;
    if (!authToken || typeof module?.fetchPatientAddresses !== 'function') {
      setAddressResource({ owner: null, items: [], loading: false });
      return;
    }
    setAddressResource({ owner: authToken, items: [], loading: true });
    module
      .fetchPatientAddresses(authToken)
      .then((items: unknown) => {
        if (active)
          setAddressResource({
            owner: authToken,
            items: Array.isArray(items) ? items : [],
            loading: false,
          });
      })
      .catch(() => {
        if (active)
          setAddressResource({ owner: authToken, items: [], loading: false });
      });
    return () => {
      active = false;
    };
  }, [authToken, module]);
  const savedAddresses =
    addressResource.owner === authToken ? addressResource.items : [];
  const savedAddressesLoading =
    addressResource.owner === authToken && addressResource.loading;

  const [address, setAddress] = useState<AddressDraft>(() =>
    toAddressDraft(module?.getCheckoutAddress?.()?.address),
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    () => {
      const saved = module?.getCheckoutAddress?.();
      return saved?.useExistingAddress && saved.selectedAddressId != null
        ? String(saved.selectedAddressId)
        : null;
    },
  );
  const typedAddress = useRef(false);

  const chooseSavedAddress = useCallback(
    (saved: any) => {
      if (!module) return;
      syncPatientInfo();
      setAddress(toAddressDraft(saved));
      setSelectedAddressId(String(saved.id));
      module.setCheckoutAddress({ ...saved }, true, String(saved.id));
      refresh();
    },
    [module, refresh, syncPatientInfo],
  );

  // Prefill a saved address once, unless the patient already started typing. The platform's address fetch may already
  // have put the default one in the checkout draft, and the form must show the address the order ships to.
  useEffect(() => {
    if (
      !module ||
      typedAddress.current ||
      selectedAddressId ||
      savedAddresses.length === 0
    )
      return;
    const draft = module.getCheckoutAddress?.();
    const inDraft =
      draft?.useExistingAddress && draft.selectedAddressId != null
        ? savedAddresses.find(
            (saved: any) =>
              String(saved.id) === String(draft.selectedAddressId),
          )
        : undefined;
    if (
      !inDraft &&
      !draft?.useExistingAddress &&
      hasText(draft?.address?.line1)
    )
      return;
    chooseSavedAddress(
      inDraft ??
        savedAddresses.find((saved: any) => saved.is_default) ??
        savedAddresses[0],
    );
  }, [module, savedAddresses, selectedAddressId, chooseSavedAddress]);

  const editAddress = (field: keyof AddressDraft, next: string) => {
    if (!module || locked) return;
    typedAddress.current = true;
    syncPatientInfo();
    const draft = { ...address, [field]: next };
    // A full ZIP fills an empty State.
    if (field === 'zip' && next.length === 5 && !draft.state) {
      const states = zipStates(next);
      if (states.length === 1) draft.state = states[0];
    }
    // An edit answers the last Continue message (such as a ZIP in another state); Continue checks again.
    setActionError('');
    setAddress(draft);
    setSelectedAddressId(null);
    // An edited address is a new address: never send the saved address id with it.
    module.setCheckoutAddress(
      { ...draft, country: draft.country || 'US' },
      false,
    );
    refresh();
  };

  const chooseNewAddress = () => {
    if (!module || locked) return;
    typedAddress.current = true;
    const draft = toAddressDraft(null);
    setAddress(draft);
    setSelectedAddressId(null);
    module.setCheckoutAddress(draft, false);
    refresh();
  };

  // Payment state and the reset of a stale "complete" value.
  const checkout = isEmr && module ? checkoutState(module, purchase) : null;
  const paymentSignature = checkout?.signature ?? null;
  useEffect(() => {
    if (!module?.isEmr || !value || typeof value !== 'object') return;
    if (value.complete && !isPaymentComplete(value, module, purchase))
      emit({ complete: false });
  }, [value, module, purchase, paymentSignature, authToken, emit]);

  const submitSurvey = survey.submit as unknown as (
    values?: Record<string, unknown>,
  ) => Promise<void> | void;

  const enrollmentRecorded = (): boolean => {
    try {
      return module?.isEnrollmentCompleted?.() === true;
    } catch {
      return false;
    }
  };

  // The layout's Back stays usable while the card is confirmed. If the page has gone when the confirmation fails, the
  // checkout it was for is released here, since the unmount skipped it.
  const releaseAfterUnmount = () => {
    const held = purchaseRef.current;
    if (!stepMode || mountedRef.current || !held || !module) return;
    purchaseRef.current = null;
    releaseCheckout(module, held);
  };

  const finishOrder = async (result: unknown): Promise<void> => {
    if (!module || busy.current || survey.isSubmitting) return;
    if (stepMode && orderInFlight.current) {
      setPending(true);
      const started = Date.now();
      while (orderInFlight.current && Date.now() - started < 15000)
        await new Promise((resolve) => window.setTimeout(resolve, 200));
      if (!mountedRef.current) return;
      setPending(false);
      if (orderInFlight.current) {
        setActionError(copy.submitErrorMessage);
        return;
      }
      return finishOrder(result);
    }
    if (enrollmentRecorded()) {
      setOrderSubmitted(true);
      return;
    }
    busy.current = true;
    if (stepMode) orderInFlight.current = true;
    setPending(true);
    setActionError('');
    setSubmitStalled(false);
    let submitted = false;
    try {
      const session = await module.validatePatientToken();
      if (session && (session.success === false || session.valid === false)) {
        throw new Error(
          session.error || session.message || copy.verificationRequiredMessage,
        );
      }
      // The verified session carries contact fields the stored login record can lack, such as the phone, and the
      // platform's profile fetch returns nothing for this API's response shape, so fill the gaps before sending.
      const verified = dataObject(session?.patient);
      syncPatientInfo({
        first_name: verified.firstName ?? verified.first_name,
        last_name: verified.lastName ?? verified.last_name,
        email: verified.email,
        phone: verified.phone,
      });
      const shipping = module.getCheckoutAddress?.()?.address;
      const eligibility = shipping
        ? module.validateAddressStateForEmrPlan(shipping)
        : { valid: false };
      if (!eligibility?.valid)
        throw new Error(ineligibleStateText(module, copy, shipping));
      // Core submit skips validateValue, so re-check the payment against the current selection right before sending.
      if (!isPaymentComplete(result, module, purchaseRef.current))
        throw new Error(copy.selectionChangedMessage);
      // Back during the session check unmounts the page; the order then waits until the patient completes it again.
      if (stepMode && !mountedRef.current) return;
      // A page after Payment (such as a post-purchase offer) submits the order itself, so move on with the payment.
      if (stepMode && !surveyRef.current.isLastPage) {
        emit(result as Record<string, unknown>);
        surveyRef.current.goToNextBlock({ [fieldName]: result });
        return;
      }
      await submitSurvey({ ...survey.values, [fieldName]: result });
      submitted = true;
      // Core's submit swallows a failed order, so the memory goes only once the enrollment is recorded.
      if (stepMode && enrollmentRecorded()) clearMemory(module);
    } catch (caught) {
      if (mountedRef.current)
        setActionError(
          caught instanceof Error && caught.message
            ? caught.message
            : copy.submitErrorMessage,
        );
    } finally {
      busy.current = false;
      if (stepMode) orderInFlight.current = false;
      if (!submitted) {
        if (mountedRef.current) setPending(false);
      } else {
        // The host leaves the page after a successful enrollment, and the module records it once the order call
        // returns. Keep the button busy until either happens; after 20 s say the order is being confirmed.
        const started = Date.now();
        const check = () => {
          if (!mountedRef.current) return;
          if (enrollmentRecorded()) {
            setPending(false);
            setOrderSubmitted(true);
          } else if (Date.now() - started >= 20000) {
            setPending(false);
            setSubmitStalled(true);
          } else window.setTimeout(check, 250);
        };
        window.setTimeout(check, 250);
      }
    }
  };

  // After a successful order the platform opens the Thank You page and the patient's account. If it hasn't within
  // 5 s, open the patient portal's login so the patient isn't left on the checkout.
  useEffect(() => {
    if (!orderSubmitted || !hasText(copy.portalLinkUrl)) return;
    const timer = window.setTimeout(() => {
      if (mountedRef.current) window.location.assign(copy.portalLinkUrl);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [orderSubmitted, copy.portalLinkUrl]);

  const completeOrder = () => {
    if (!module || locked || busy.current || orderSubmitted) return;
    setActionError('');
    if (isPaymentComplete(valueRef.current, module, purchaseRef.current)) {
      void finishOrder(valueRef.current);
      return;
    }
    if (billingOptionId != null && quoteBusy) {
      setActionError(copy.quoteLoadingMessage);
      return;
    }
    const problem = checkoutError(module, copy, prepaid);
    if (problem) {
      setActionError(problem);
      return;
    }
    const form = formRef.current;
    if (!form || form.dataset.ready !== 'true') {
      setActionError(copy.paymentLoadingMessage);
      return;
    }
    if (pendingPayment.current) return;
    pendingPayment.current = true;
    continueAfterPayment.current = true;
    paymentInFlight.current = true;
    setPending(true);
    form.requestSubmit();
  };

  const applyCoupon = async () => {
    if (!module || selectionLocked) return;
    const code = couponInput.trim();
    if (!code) return;
    const email = patientContact(module).email.trim();
    if (!authToken || !email) {
      setCouponError(copy.couponEmailRequiredText);
      return;
    }
    // A prepaid coupon is priced by the server quote, which runs again with the code.
    if (billingOptionId != null) {
      setPrepaidCoupon(code.toUpperCase());
      setCouponInput('');
      setCouponError('');
      return;
    }
    couponBusyRef.current = true;
    setCouponBusy(true);
    setCouponError('');
    try {
      const plan = dataObject(module.plan);
      const subtotal = checkoutPricing(module).subtotal;
      // The EMR utils take (email, code, subtotal); the older module also needs the plan and drug context.
      const result = utils
        ? await module.applyCoupon(email, code, subtotal)
        : await module.applyCoupon(
            email,
            code,
            plan.id,
            undefined,
            undefined,
            subtotal,
            {
              emrTreatmentPlanId: plan.id,
              selectedMerchantDrugIds: module.getSelectedEmrMerchantDrugIds?.(),
            },
          );
      if (
        result &&
        (result.success === false ||
          result.valid === false ||
          result.isValid === false)
      ) {
        const details = Object.values(dataObject(result.errors))
          .flat()
          .join(' ');
        throw new Error(
          copy.couponInvalidText,
        );
      }
      setCouponInput('');
    } catch (caught) {
      setCouponError(
        caught instanceof Error && caught.message
          ? caught.message
          : copy.couponInvalidText,
      );
    } finally {
      couponBusyRef.current = false;
      setCouponBusy(false);
      refresh();
    }
  };

  const removeCoupon = () => {
    if (!module || selectionLocked) return;
    setPrepaidCoupon('');
    module.setCheckoutCouponData?.(null);
    setCouponError('');
    refresh();
  };

  const jumpToCheckout = () =>
    checkoutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!module || !isEmr) {
    return (
      <div ref={setRootRef} className="w-full min-w-0">
        <InlineMessage>{copy.unavailableMessage}</InlineMessage>
      </div>
    );
  }

  // Complete My Order looks unavailable until the details, the address and the card are in. A tap still works: it
  // brings the first missing part into view (the shipping details, then the card), and the message under the button
  // says what is missing.
  const shippingProblem = shippingError(module, copy);
  const missingShipping =
    shippingProblem !== null &&
    shippingProblem !== copy.verificationRequiredMessage;
  const orderReady =
    paymentComplete || (!checkoutError(module, copy, prepaid) && !cardIncomplete);
  const nudgeThenComplete = (fromBar: boolean) => {
    if (planMissing) {
      setActionError(copy.planRequiredMessage);
      bringIntoView(planRef.current);
      return;
    }
    const target =
      missingShipping && shippingRef.current
        ? shippingRef.current
        : fromBar || !orderReady
          ? paymentRef.current
          : null;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    completeOrder();
  };

  // Module reads happen on every render: the module mutates internally and refresh() re-renders.
  const plan = dataObject(module.plan);
  const options = planChoices(module, copy, purchase);
  const selectedVariantId: string | null =
    module.getSelectedEmrVariantId?.() ??
    checkout?.selection?.variantId ??
    null;
  const selectedKey = choiceKey(selectedVariantId ?? '', billingOptionId);
  const selectedOption =
    options.find((option) => option.key === selectedKey) ?? null;
  // A finished payment counts as a pick. Until a pick, Complete My Order and Continue send the patient to the plans.
  // The recommended plan starts out chosen: until the patient picks another, it shows as selected and Continue is ready.
  const planChosen =
    planPicked || paymentComplete || Boolean(selectedOption?.recommended);
  const planMissing = choicesShown && options.length > 0 && !planChosen;
  // Where the patient goes once the add-ons are settled: Shipping on the one-page checkout, Continue on Your plan,
  // the card on a payment page.
  const nextStepTarget = () =>
    step === 'selection'
      ? continueRef.current
      : step === 'single'
        ? shippingRef.current
        : paymentRef.current;
  // After the render, so the add-ons the new plan shows are in place.
  const moveOnFromPlan = () =>
    window.requestAnimationFrame(() =>
      addOnRef.current
        ? bringIntoView(addOnRef.current)
        : bringIntoView(
            nextStepTarget(),
            step === 'selection' ? 'center' : 'start',
          ),
    );
  // Opens the upsell offer once per visit, for the first add-on not yet added; false when there's nothing to offer.
  const openUpsell = () => {
    const offered =
      upsellLook !== 'off' && !selectionLocked && !readMemory(module).upsellShown
        ? optionalDrugs.find((drug) => !module.isOptionalDrugSelected(drug.id))
        : null;
    if (!offered) return false;
    writeMemory(module, { upsellShown: true });
    setUpsellDrugId(offered.id);
    return true;
  };
  // On Shipping the offer opens from Continue to payment, so settling it goes on to Payment.
  const offerOnContinue = step === 'shipping';
  const pickPlan = () => {
    setPlanPicked(true);
    writeMemory(module, { planPicked: true });
    // The first pick of the visit opens the upsell offer instead.
    if (!offerOnContinue && openUpsell()) return;
    moveOnFromPlan();
  };
  const closeUpsell = () => {
    setUpsellDrugId(null);
    if (offerOnContinue) survey.goToNextBlock();
    else moveOnFromPlan();
  };
  const addUpsell = () => {
    const drugId = upsellDrugId;
    setUpsellDrugId(null);
    if (drugId && !module.isOptionalDrugSelected(drugId))
      update(() => module.toggleOptionalDrug(drugId));
    if (offerOnContinue) {
      survey.goToNextBlock();
      return;
    }
    // The add-on is settled, so the patient goes on to the next step.
    window.requestAnimationFrame(() =>
      bringIntoView(
        nextStepTarget(),
        step === 'selection' ? 'center' : 'start',
      ),
    );
  };
  const maxSavings = Math.max(0, ...options.map((option) => option.savings));
  const isPrepaid = billingOptionId != null;
  const quote = isPrepaid ? (purchase?.quote ?? null) : null;
  // Payment for a prepaid plan waits for a live quote. The disclaimer under Complete My Order is the agreement to its
  // terms, so the draft marks them accepted with the payment.
  const quoteReady =
    !isPrepaid || (quoteIsLive(quote) && !quoteBusy && !quoteError);
  const variant = checkout?.selection?.variant;
  // Add-ons follow the chosen plan, not the selected variant: a prepaid bundle keeps the default variant selected.
  const bundleSize =
    selectedOption?.addOnUnits ??
    Math.max(1, Number(variant?.default_dispense_bundle_size ?? 1));
  const customVariantPricing = variant?.price != null;
  const pricing = checkoutPricing(module, purchase);
  const contact = authToken ? patientContact(module) : null;
  // Earlier intake blocks normally collect these; ask here only for what the verified profile lacks.
  const profile = authToken
    ? dataObject(module.getReferencePatient?.() || module.getStoredPatient?.())
    : {};
  const contactFields = (
    [
      [
        'first_name',
        copy.firstNameLabel,
        'given-name',
        profile.firstName ?? profile.first_name,
      ],
      [
        'last_name',
        copy.lastNameLabel,
        'family-name',
        profile.lastName ?? profile.last_name,
      ],
      ['email', copy.emailLabel, 'email', profile.email],
    ] as const
  )
    .filter(([, , , known]) => authToken && !hasText(known))
    .map(([key, label, autoComplete]) => ({ key, label, autoComplete }));
  const editContact = (
    field: 'first_name' | 'last_name' | 'email',
    next: string,
  ) => {
    if (!module || selectionLocked) return;
    // Coupons are priced for an email, so a new email drops any applied code.
    if (field === 'email') invalidateCoupon(module);
    module.setCheckoutPatientInfo({ ...patientContact(module), [field]: next });
    refresh();
  };
  const firstName = contact?.first_name?.trim() ?? '';
  const planName = String(plan.name ?? '');
  const headerTitle = fill(
    firstName ? copy.headerTitle : copy.headerTitleFallback,
    { firstName, planName },
  ).trim();
  const benefitsTitle = fill(
    firstName ? copy.benefitsTitle : copy.benefitsTitleFallback,
    { firstName },
  );

  const medications: MedicationItem[] = [
    ...(module.getDrugGroups?.() ?? [])
      .filter((group: any) => group.drugs?.length)
      .flatMap((group: any) => {
        const selectedIds: number[] =
          module.getDrugGroupSelection(group.id) ?? [];
        // A "pick any" group lists each drug on its own, with nothing to swap.
        if (group.selection_type === 'multi')
          return group.drugs.map((drug: any) => ({
            key: `group-${group.id}-${drug.id}`,
            group,
            multi: true,
            drug,
            phaseId: selectedIds.includes(drug.id)
              ? module.getGroupDrugPhase(group.id, drug.id)
              : null,
            selected: selectedIds.includes(drug.id),
          }));
        const selected = group.drugs.find((drug: any) =>
          selectedIds.includes(drug.id),
        );
        const drug =
          selected ??
          group.drugs.find((candidate: any) => candidate.is_default_option) ??
          group.drugs[0];
        return {
          key: `group-${group.id}`,
          group,
          drug,
          phaseId: selected
            ? module.getGroupDrugPhase(group.id, drug.id)
            : null,
          selected: Boolean(selected),
        };
      }),
    ...(module.getStandaloneDrugs?.() ?? []).map((drug: any) => ({
      key: `drug-${drug.id}`,
      group: null,
      drug,
      phaseId: module.getStandaloneDrugPhase(drug.id),
      selected: true,
    })),
  ];
  const ordered = medications.filter((item) => item.selected);
  const medicationTitle = (item: MedicationItem): string => {
    const phase = getSelectedPhase(item.drug, item.phaseId);
    return phase
      ? getPhaseDrugName(phase, item.drug)
      : item.drug?.drug_name || 'Medication';
  };

  const optionalDrugs: any[] = module.getOptionalDrugs?.() ?? [];
  const selectedOptional = optionalDrugs.filter((drug) =>
    module.isOptionalDrugSelected(drug.id),
  );
  const optionalTotal = selectedOptional.reduce(
    (sum, drug) => sum + module.getDrugPrice(drug) * bundleSize,
    0,
  );
  const eligibility = address.state
    ? module.validateAddressStateForEmrPlan({ ...address })
    : { valid: true };
  const Payment = module.StripePaymentForm;
  const hasCouponSupport = typeof module.applyCoupon === 'function';
  // Nothing is charged until a provider prescribes, so Due now is always $0, even when a hold is placed.
  const dueNowAmount = 0;

  const preferredMessage = {
    idle: '',
    loading: copy.preferredLoadingMessage,
    applied: fill(copy.preferredAppliedTemplate, { drug: preferred.drugs }),
    kept: copy.preferredKeptMessage,
    none: copy.preferredNoneMessage,
    unavailable: copy.preferredUnavailableMessage,
  }[preferred.status];

  const orderedName = ordered.map(medicationTitle).join(' + ');
  const firstOrdered = ordered[0];
  const firstPhase = firstOrdered
    ? getSelectedPhase(firstOrdered.drug, firstOrdered.phaseId)
    : null;
  const summaryChips = firstOrdered
    ? [
        capitalize(firstOrdered.drug?.dosage_form),
        capitalize(
          String(firstPhase?.frequency ?? firstOrdered.drug?.frequency ?? ''),
        ),
      ].filter(hasText)
    : [];
  const summaryRowClass = 'flex items-start justify-between gap-3 py-4';

  const discountField = hasCouponSupport ? (
    pricing.couponCode ? null : discountOpen ? (
      <div className="space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(event) => {
              setCouponInput(event.target.value);
              setCouponError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void applyCoupon();
              }
            }}
            placeholder={copy.discountPlaceholder}
            aria-label={copy.discountPlaceholder}
            disabled={selectionLocked}
            // The basic look opens the field with the page, where focusing it would jump there and raise the keyboard.
            autoFocus={!basic}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => void applyCoupon()}
            disabled={selectionLocked || !couponInput.trim()}
            className="h-12 shrink-0 rounded-full border bg-white px-6 text-base font-medium text-gray-900 disabled:cursor-not-allowed disabled:opacity-60"
            style={{ borderColor: 'var(--color-gray-300)' }}
          >
            {couponBusy ? (
              <Loader2
                className="size-4 animate-spin"
                aria-label={copy.processingLabel}
              />
            ) : (
              copy.applyLabel
            )}
          </button>
        </div>
        {couponError ? (
          <p className="text-base text-red-700" role="alert">
            {couponError}
          </p>
        ) : null}
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setDiscountOpen(true)}
        disabled={selectionLocked}
        className="block w-full rounded-xl bg-white py-3 text-center text-base text-gray-600 underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60"
        style={softShadow('0 2px 10px', 0.06)}
      >
        {copy.discountPlaceholder}
      </button>
    )
  ) : (
    <p className="flex items-center justify-center gap-2 py-1 text-base text-gray-600">
      <Tag className="size-4 shrink-0" aria-hidden="true" />
      {copy.couponUnavailableText}
    </p>
  );

  // Until the first lookup for these answers settles, the summary would show the plan's default medication and then
  // switch to the preferred one, so it shows the lookup's loading line instead.
  const pageMemory = stepMode && module ? readMemory(module) : {};
  const summaryPending =
    stepMode &&
    preselects &&
    resolverApplies &&
    !disabled &&
    !paymentComplete &&
    (preferred.status === 'idle' || preferred.status === 'loading') &&
    pageMemory.preferredFor !== answersKey &&
    pageMemory.pickedFor !== answersKey &&
    // After the patient's own pick no lookup runs (see the effect above), so nothing would end the wait. Their pick
    // stands, across Back and reloads.
    !medicationPicked(module);

  const totalBand = (
    <div
      className="flex items-center justify-between gap-3 rounded-2xl px-4 py-4"
      style={{ backgroundImage: brand.tint }}
    >
      <GradientText brand={brand} className="text-xl">
        {copy.totalIfPrescribedLabel}
      </GradientText>
      {/* No plan is picked until the patient picks one, so the total reads $0 until then. */}
      <GradientText brand={brand} className="text-xl">
        {formatMoney(planMissing ? 0 : pricing.total, true)}
      </GradientText>
    </div>
  );

  const orderSummary = summaryPending ? (
    <p
      role="status"
      className="flex items-center gap-2 border-t border-gray-200 pt-4 text-base text-gray-600"
    >
      <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      {copy.preferredLoadingMessage}
    </p>
  ) : (
    <div className="space-y-4">
      {beforePayment ? null : discountField}

      {/* The medication row runs straight into the line items, without a divider. */}
      <div className="border-t border-gray-200">
        {firstOrdered ? (
          <div className="flex items-start gap-3 pt-4">
            {showImages ? (
              <MediaTile
                imageUrl={getPhaseImage(firstPhase, firstOrdered.drug)}
                label={orderedName}
                size="md"
                primary={primary}
              />
            ) : null}
            <div className="min-w-0 space-y-1">
              <p className={medicationNameClass}>{orderedName}</p>
              {selectedOption ? (
                <p className="text-base leading-5" style={secondaryTone}>
                  {fill(copy.summaryPlanTemplate, {
                    plan: selectedOption.name,
                  })}
                </p>
              ) : null}
              {summaryChips.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {/* Text only: the first chip is the dosage form, which isn't always an injection. */}
                  {summaryChips.map((chip) => (
                    <span
                      key={chip}
                      className="rounded-md border bg-white px-2.5 py-1 text-xs leading-[14px] tracking-[-0.02em] text-gray-900"
                      style={{ borderColor: 'var(--color-gray-300)' }}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
        <dl className="divide-y divide-gray-200">
          <div className={summaryRowClass}>
            <dt className="min-w-0">
              <span className="block text-balance text-base leading-5 text-gray-900">
                {orderedName || selectedOption?.name}
                {selectedOption && selectedOption.displayPrice > 0 ? (
                  <span>
                    {' ('}
                    {selectedOption.savings > 0 ? (
                      <s className="text-gray-600">
                        {formatMoney(
                          selectedOption.displayPrice + selectedOption.savings,
                        )}
                      </s>
                    ) : null}
                    {selectedOption.savings > 0 ? ' ' : null}
                    {formatMoney(selectedOption.displayPrice)}
                    {selectedOption.suffix})
                  </span>
                ) : null}
              </span>
              {selectedOption?.billingLabel ? (
                <span className="block text-base text-gray-600">
                  {selectedOption.billingLabel}
                </span>
              ) : null}
            </dt>
            <dd className="shrink-0 text-base leading-5 text-gray-900">
              {/* The subtotal, a prepaid quote's included, counts the add-ons, which have their own lines below. */}
              {formatMoney(Math.max(0, pricing.subtotal - optionalTotal), true)}
            </dd>
          </div>
          {selectedOptional.map((drug) => (
            <div key={drug.id} className={summaryRowClass}>
              <dt className="flex min-w-0 items-start gap-3">
                {showImages ? (
                  <MediaTile
                    imageUrl={getPhaseImage(
                      getSelectedPhase(
                        drug,
                        module.getOptionalDrugPhase(drug.id),
                      ),
                      drug,
                    )}
                    label={drug.drug_name}
                    size="sm"
                    primary={primary}
                  />
                ) : null}
                <span className="min-w-0">
                  <span className="block text-base leading-5 text-gray-900">
                    {drug.drug_name}
                  </span>
                  <span className="block text-base text-gray-600">
                    {copy.summaryAddOnLabel}
                  </span>
                </span>
              </dt>
              <dd className="shrink-0 text-base leading-5 text-gray-900">
                {formatMoney(module.getDrugPrice(drug) * bundleSize, true)}
              </dd>
            </div>
          ))}
          {pricing.couponCode ? (
            <div className={summaryRowClass}>
              <dt className="flex min-w-0 flex-wrap items-center gap-x-2 text-base leading-5 text-gray-600">
                <span>
                  {fill(copy.discountLineTemplate, {
                    code: pricing.couponCode,
                  })}
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  hidden={beforePayment}
                  disabled={selectionLocked}
                  className="inline-flex items-center gap-1 text-base text-gray-600 underline underline-offset-4 disabled:opacity-50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  {copy.changeCouponLabel}
                </button>
              </dt>
              <dd
                className="shrink-0 text-base leading-5"
                style={{
                  color: theme.colors?.success || themes.default.colors.success,
                }}
              >
                - {formatMoney(pricing.discount, true)}
              </dd>
            </div>
          ) : null}
          {hasText(copy.shippingLineLabel) ? (
            <div className={summaryRowClass}>
              <dt className="text-base leading-5 text-gray-600">
                {copy.shippingLineLabel}
              </dt>
              <dd className="shrink-0 text-base leading-5 text-gray-900">
                {formatMoney(0)}
              </dd>
            </div>
          ) : null}
          <div className={summaryRowClass}>
            <dt className="text-base leading-5 font-bold" style={secondaryTone}>
              {copy.dueNowLabel}
            </dt>
            <dd className="shrink-0 text-base leading-5 font-bold text-gray-900">
              {formatMoney(dueNowAmount)}
            </dd>
          </div>
        </dl>
      </div>

      {totalBand}
    </div>
  );

  const summaryBar = (
    <button
      type="button"
      onClick={() => setSummaryOpen((open) => !open)}
      aria-expanded={summaryOpen}
      aria-controls={`${fieldName}-order-summary`}
      className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
    >
      <span className="flex min-w-0 items-baseline gap-2 text-base leading-5">
        <span className="truncate font-medium text-gray-900">
          {copy.summaryToggleLabel}
        </span>
      </span>
      <ChevronDown
        className={cn(
          'size-5 shrink-0 text-gray-600 transition-transform duration-200',
          summaryOpen && 'rotate-180',
        )}
        aria-hidden="true"
      />
    </button>
  );

  // The steps the shopper acts on are numbered in every look: each medication card, then the plan, then the add-ons.
  const titled = stepTitle;
  const planStep = medications.length + 1;
  // On the basic look the plan's benefits close step 1's card, so they read as part of the medication.
  const stepBenefits =
    benefits.length > 0 ? (
      <div className="space-y-3 px-1 pt-4">
        <h3 className="text-base leading-6 font-semibold text-gray-900">{benefitsTitle}</h3>
        <ul className="space-y-2">
          {benefits.map((benefit, index) => (
            <li
              key={`${benefit.title}-${index}`}
              className="flex items-start gap-3 text-base leading-snug text-gray-900"
            >
              <Check
                className="mt-0.5 size-5 shrink-0"
                style={{ color: primary }}
                aria-hidden="true"
              />
              <span>
                <span className="font-semibold">{benefit.title}</span>
                {benefit.description ? ` ${benefit.description}` : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  const medicationSection = medications.map((item, index) => {
    const phase = getSelectedPhase(item.drug, item.phaseId);
    const phases = getActivePhases(item.drug);
    const drugDrawer = `${item.key}:drug`;
    const doseDrawer = `${item.key}:dose`;
    const canSwitchDrug = Boolean(
      item.group &&
      !item.multi &&
      (item.group.drugs.length > 1 || !item.selected),
    );
    const canChangeDose = item.selected && showDoseOptions && phases.length > 0;
    // Drug names carry the starting dose, so the title follows the selected cycle to agree with the Dose row.
    const cardTitle = item.selected
      ? medicationTitle(item)
      : item.group?.name || copy.drugDrawerTitle;
    const cardImage = item.selected ? getPhaseImage(phase, item.drug) : null;
    const toggleDrawer = (id: string) =>
      setOpenDrawer((open) => (open === id ? null : id));
    const closeDrawer = () => setOpenDrawer(null);

    return (
      <div key={item.key} className={cardClass} style={cardStyle}>
        <div className="space-y-4 rounded-2xl bg-gray-50 p-4">
          <h3 className={headingClass}>
            {titled(index + 1, copy.medicationTitle)}
          </h3>
          <div className="checkout-med-row">
            <style>{MEDICATION_ROW_CSS}</style>
            <div
              className={cn(
                'checkout-med-grid',
                !(showImages && cardImage) && 'checkout-med-plain',
              )}
            >
              {/* Without a product photo the name takes the full width, so long drug names wrap less on phones. */}
              {showImages && cardImage ? (
                <div className="checkout-med-photo">
                  <MediaTile
                    imageUrl={cardImage}
                    label={cardTitle}
                    primary={primary}
                  />
                </div>
              ) : null}
              <p className={cn(medicationNameClass, 'min-w-0')}>{cardTitle}</p>
              {item.selected ? (
                <div className="checkout-med-details">
                <DetailTable
                  rows={[
                    [
                      copy.medicationTypeLabel,
                      capitalize(item.drug?.dosage_form),
                    ],
                    [
                      copy.medicationDoseLabel,
                      String(phase?.strength ?? item.drug?.strength ?? ''),
                    ],
                    [
                      copy.medicationTakeLabel,
                      String(phase?.frequency ?? item.drug?.frequency ?? ''),
                    ],
                  ]}
                />
                </div>
              ) : null}
            </div>
          </div>

          {canSwitchDrug || canChangeDose ? (
            <div className="space-y-2">
              {hasText(copy.medicationOptionsLabel) ? (
                <p className="text-center text-base" style={secondaryTone}>
                  {copy.medicationOptionsLabel}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {canSwitchDrug ? (
                  <DrawerToggle
                    label={copy.seeOtherOptionsLabel}
                    open={openDrawer === drugDrawer}
                    onClick={() => toggleDrawer(drugDrawer)}
                    disabled={selectionLocked}
                    controls={`${fieldName}-${drugDrawer}`}
                  />
                ) : null}
                {canChangeDose ? (
                  <DrawerToggle
                    label={copy.changeDoseLabel}
                    open={openDrawer === doseDrawer}
                    onClick={() => toggleDrawer(doseDrawer)}
                    disabled={selectionLocked}
                    controls={`${fieldName}-${doseDrawer}`}
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {openDrawer === drugDrawer && canSwitchDrug ? (
            <div
              id={`${fieldName}-${drugDrawer}`}
              className="space-y-2"
              role="radiogroup"
              aria-label={copy.drugDrawerTitle}
            >
              <p className="text-base font-medium text-gray-900">
                {copy.drugDrawerTitle}
              </p>
              {(counterpartOptionsOnly && item.selected
                ? counterpartDrugs(item.group.drugs, item.drug)
                : item.group.drugs
              ).map((drug: any) => {
                const addOn = customVariantPricing
                  ? getAddOnUnitPrice(drug, null) * bundleSize
                  : 0;
                return (
                  <ChoiceRow
                    key={drug.id}
                    selected={item.selected && drug.id === item.drug.id}
                    onClick={() => {
                      update(
                        () =>
                          module.setDrugGroupSelection(item.group.id, [
                            drug.id,
                          ]),
                        item.selected && drug.id === item.drug.id,
                        true,
                      );
                      closeDrawer();
                    }}
                    disabled={selectionLocked}
                    title={drug.drug_name}
                    detail={[capitalize(drug.dosage_form), drug.frequency]
                      .filter(hasText)
                      .join(' · ')}
                    aside={optionPriceAside(
                      optionPriceDisplay,
                      addOn,
                      customVariantPricing
                        ? getAddOnUnitPrice(item.drug, null) * bundleSize
                        : 0,
                      item.selected && drug.id === item.drug.id,
                    )}
                    imageUrl={getDrugImage(drug)}
                    showImage={showImages}
                    brand={brand}
                    selectedLabel={copy.selectedLabel}
                  />
                );
              })}
            </div>
          ) : null}

          {openDrawer === doseDrawer && canChangeDose ? (
            <div
              id={`${fieldName}-${doseDrawer}`}
              className="space-y-2"
              role="radiogroup"
              aria-label={copy.doseDrawerTitle}
            >
              <p className="text-base font-medium text-gray-900">
                {copy.doseDrawerTitle}
              </p>
              {[null, ...phases].map((option: any) => {
                const phaseId: string | null = option?.id ?? null;
                const addOn =
                  customVariantPricing && option?.add_on_price != null
                    ? Number(option.add_on_price) * bundleSize
                    : 0;
                const writePhase = () =>
                  item.group
                    ? module.setGroupDrugPhase(
                        item.group.id,
                        item.drug.id,
                        phaseId,
                      )
                    : module.setStandaloneDrugPhase(item.drug.id, phaseId);
                return (
                  <ChoiceRow
                    key={phaseId ?? 'standard'}
                    selected={item.phaseId === phaseId}
                    onClick={() => {
                      update(writePhase, item.phaseId === phaseId, true);
                      closeDrawer();
                    }}
                    disabled={selectionLocked}
                    title={
                      option
                        ? phaseCycleLabel(copy, option)
                        : copy.standardDoseLabel
                    }
                    detail={[
                      option?.strength ?? (option ? '' : item.drug.strength),
                      option?.frequency ?? (option ? '' : item.drug.frequency),
                    ]
                      .filter(hasText)
                      .join(' · ')}
                    aside={optionPriceAside(
                      optionPriceDisplay,
                      addOn,
                      customVariantPricing
                        ? Number(
                            phases.find((p: any) => p.id === item.phaseId)
                              ?.add_on_price ?? 0,
                          ) * bundleSize
                        : 0,
                      item.phaseId === phaseId,
                    )}
                    imageUrl={
                      option
                        ? getPhaseImage(option, item.drug)
                        : getDrugImage(item.drug)
                    }
                    showImage={false}
                    brand={brand}
                    selectedLabel={copy.selectedLabel}
                  />
                );
              })}
            </div>
          ) : null}
        </div>
        {basic && index === 0 ? stepBenefits : null}
      </div>
    );
  });

  const planSection = (
    <div
      ref={planRef}
      className={cn(cardClass, 'space-y-4')}
      style={{ ...cardStyle, scrollMarginTop: basic ? 24 : 144 }}
    >
      <div className="space-y-1">
        <h3 className={headingClass}>
          {titled(planStep, copy.planTitle)}
        </h3>
        {hasText(copy.planSubtitle) ? (
          <p className="text-base" style={subtitleStyle}>{copy.planSubtitle}</p>
        ) : null}
      </div>
      {options.length === 0 ? (
        <InlineMessage>{copy.emptyPlanMessage}</InlineMessage>
      ) : (
        <div
          className="space-y-2"
          role="radiogroup"
          aria-label={copy.planTitle}
        >
          {options.map((option) => {
            const selected = planChosen && option.key === selectedKey;
            // Unselected savings bars are grey, darkest for the biggest saving.
            const ratio = maxSavings > 0 ? option.savings / maxSavings : 0;
            const showBar = option.savings > 0 || option.recommended;
            // The recommended plan keeps the gradient until another plan is picked, to draw the eye to it. Once a plan
            // is picked, every other plan grays out.
            const highlighted = selected || (option.recommended && !planChosen);
            const dimmed = planChosen && !selected;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  update(() => {
                    module.setSelectedEmrVariantId(option.variantId);
                    if (prepaidEnabled)
                      module.setSelectedEmrBillingOptionId(
                        option.billingOptionId,
                      );
                  }, option.key === selectedKey);
                  setActionError('');
                  pickPlan();
                }}
                disabled={selectionLocked}
                className={cn(
                  'block w-full overflow-hidden text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                  !highlighted && 'border bg-gray-50',
                )}
                style={{
                  ...optionRadius,
                  ...(dimmed ? { opacity: 0.5 } : null),
                  ...(highlighted
                    ? gradientBorder(brand, 'var(--color-gray-50)', brand.tint)
                    : { borderColor: 'var(--checkout-option-border)' }),
                }}
              >
                {showBar ? (
                  <span
                    className={cn(
                      'flex flex-wrap items-center justify-center gap-x-2 px-3 py-1.5 text-[13px] font-medium',
                      highlighted ? 'text-white' : 'text-gray-900',
                    )}
                    style={
                      highlighted
                        ? { backgroundImage: brand.gradient }
                        : {
                            backgroundColor: withAlpha(
                              ink,
                              0.04 + 0.08 * ratio,
                            ),
                          }
                    }
                  >
                    {option.savingsLabel ? (
                      <span>{option.savingsLabel}</span>
                    ) : null}
                    {option.recommended ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="size-3.5" aria-hidden="true" />
                        {copy.recommendedLabel}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                <span className="flex items-center gap-3 px-4 py-4">
                  <RadioMark selected={selected} brand={brand} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] text-gray-900">
                      {option.name}
                    </span>
                    {option.doseLabel ? (
                      <span className="block text-base" style={secondaryTone}>
                        {option.doseLabel}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-2xl tracking-[-0.02em] text-gray-900">
                    {basic && selected && option.savings > 0 ? (
                      <s
                        className="mr-1.5 text-base text-gray-500"
                        style={{ letterSpacing: 'normal' }}
                      >
                        {formatMoney(option.displayPrice + option.savings)}
                      </s>
                    ) : null}
                    {formatMoney(option.displayPrice)}
                    <span
                      className="text-base"
                      style={{ letterSpacing: 'normal' }}
                    >
                      {option.suffix}
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  // The upsell offer, in the add-on's own words: its plan price, details and description.
  const upsellDrug = upsellDrugId
    ? (optionalDrugs.find((drug) => drug.id === upsellDrugId) ?? null)
    : null;
  const upsellModal =
    upsellDrug && upsellLook !== 'off'
      ? (() => {
          const phase = getSelectedPhase(
            upsellDrug,
            module.getOptionalDrugPhase(upsellDrug.id),
          );
          const catalogueName = phase
            ? getPhaseDrugName(phase, upsellDrug)
            : upsellDrug.drug_name;
          const name = hasText(copy.upsellProductName)
            ? copy.upsellProductName
            : catalogueName;
          const monthlyPrice = module.getDrugPrice(upsellDrug);
          const price =
            monthlyPrice > 0
              ? `${formatMoney(monthlyPrice, true)}${copy.perMonthSuffix}`
              : '';
          return (
            <UpsellModal
              look={upsellLook}
              brand={brand}
              primary={primary}
              showImage={showImages}
              onAdd={addUpsell}
              onClose={closeUpsell}
              offer={{
                badge: copy.upsellBadge,
                title: fill(copy.upsellTitle, { drug: name }),
                description: upsellDrug.merchant_drug?.description ?? '',
                imageUrl: getPhaseImage(phase, upsellDrug),
                name,
                price,
                // The catalogue name without its bracketed prescribing note ("(15 tablets per month prescribed)").
                subtitle:
                  name === catalogueName
                    ? ''
                    : catalogueName.replace(/\s*\(.*$/, ''),
                rows: [
                  [copy.medicationTypeLabel, capitalize(upsellDrug.dosage_form)],
                  [
                    copy.medicationDoseLabel,
                    String(phase?.strength ?? upsellDrug.strength ?? ''),
                  ],
                  [
                    copy.medicationTakeLabel,
                    String(
                      phase?.frequency ??
                        upsellDrug.frequency ??
                        upsellDrug.sig ??
                        '',
                    ),
                  ],
                ],
                quantity: [addOnQuantity(upsellDrug), price]
                  .filter(Boolean)
                  .join('  '),
                // The design's button carries the price without "/mo", which also keeps it on one line on a phone.
                addLabel: [
                  copy.addOnButtonLabel,
                  monthlyPrice > 0 ? formatMoney(monthlyPrice, true) : '',
                ]
                  .filter(Boolean)
                  .join(' '),
                declineLabel: copy.upsellDeclineLabel,
              }}
            />
          );
        })()
      : null;

  const addOnSection =
    optionalDrugs.length > 0 ? (
      <div
        ref={addOnRef}
        className={cn(cardClass, 'space-y-5')}
        style={{ ...cardStyle, scrollMarginTop: basic ? 24 : 144 }}
      >
        <div className="space-y-1">
          <h3 className={headingClass}>
            {titled(planStep + 1, copy.addOnsTitle)}
          </h3>
          {hasText(copy.addOnsSubtitle) ? (
            <p className="text-base" style={subtitleStyle}>{copy.addOnsSubtitle}</p>
          ) : null}
        </div>
        {optionalDrugs.map((drug, index) => {
          const isSelected = module.isOptionalDrugSelected(drug.id);
          const phaseId: string | null = module.getOptionalDrugPhase(drug.id);
          const phase = getSelectedPhase(drug, phaseId);
          const phases = getActivePhases(drug);
          // The add-on is charged per refill, so it shows its monthly price; the order summary shows what the plan's months add up to.
          const monthlyPrice = module.getDrugPrice(drug);
          const priceText =
            monthlyPrice > 0
              ? `${formatMoney(monthlyPrice, true)}${copy.perMonthSuffix}`
              : '';
          // A unit without a count ("tablets") says nothing, so the price then sits under the name instead.
          const quantityText = addOnQuantity(drug);
          const description = drug.merchant_drug?.description;
          return (
            <div
              key={drug.id}
              className={cn(
                'space-y-4',
                index > 0 && 'border-t border-gray-200 pt-5',
              )}
            >
              <div className="flex items-center gap-4">
                {showImages ? (
                  <MediaTile
                    imageUrl={getPhaseImage(phase, drug)}
                    label={drug.drug_name}
                    primary={primary}
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xl text-gray-900">
                    {phase ? getPhaseDrugName(phase, drug) : drug.drug_name}
                  </p>
                  {priceText && phases.length === 0 ? (
                    <p className="text-base text-gray-600">{priceText}</p>
                  ) : null}
                </div>
              </div>
              {hasText(description) ? (
                <p className="text-base" style={secondaryTone}>
                  {description}
                </p>
              ) : null}
              {hasText(copy.addOnSavingsTitle) ? (
                <div
                  className="flex items-center gap-4 rounded-2xl p-4"
                  style={gradientBorder(brand, 'white')}
                >
                  <span
                    className="flex size-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundImage: brand.tint }}
                    aria-hidden="true"
                  >
                    <Tag className="size-5" style={{ color: primary }} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-base text-gray-900">
                      {copy.addOnSavingsTitle}
                    </p>
                    {hasText(copy.addOnSavingsText) ? (
                      <p className="text-base leading-snug text-gray-600">
                        {copy.addOnSavingsText}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <DetailTable
                rows={[
                  [copy.medicationTypeLabel, capitalize(drug.dosage_form)],
                  [
                    copy.medicationDoseLabel,
                    String(phase?.strength ?? drug.strength ?? ''),
                  ],
                  [
                    copy.medicationTakeLabel,
                    String(
                      phase?.frequency ?? drug.frequency ?? drug.sig ?? '',
                    ),
                  ],
                  // With no quantity choices the quantity is a fact about the add-on, so it reads as a row.
                  ...(phases.length === 0 && quantityText
                    ? [[copy.addOnQuantityLabel, quantityText] as [string, string]]
                    : []),
                ]}
              />
              {phases.length > 0 ? (
                <div
                  className="relative rounded-xl"
                  style={gradientBorder(brand, 'white')}
                >
                  <select
                    value={phaseId ?? ''}
                    onChange={(event) =>
                      update(() =>
                        module.setOptionalDrugPhase(
                          drug.id,
                          event.target.value || null,
                        ),
                      )
                    }
                    disabled={selectionLocked}
                    aria-label={copy.addOnQuantityLabel}
                    className="h-11 w-full min-w-0 appearance-none rounded-xl bg-transparent pl-4 pr-10 text-base text-gray-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {[quantityText || copy.standardDoseLabel, priceText]
                        .filter(Boolean)
                        .join('  ')}
                    </option>
                    {phases.map((option: any) => {
                      const optionQuantity = [
                        option.quantity,
                        option.quantity_unit,
                      ]
                        .filter((part) => part != null && part !== '')
                        .join(' ');
                      return (
                        <option key={option.id} value={option.id}>
                          {optionQuantity ||
                            option.strength ||
                            phaseCycleLabel(copy, option)}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-gray-600"
                    aria-hidden="true"
                  />
                </div>
              ) : null}
              {basic ? (
                <button
                  type="button"
                  onClick={() =>
                    update(() => module.toggleOptionalDrug(drug.id))
                  }
                  onMouseEnter={() => setHoveredAddOn(drug.id)}
                  onMouseLeave={() => setHoveredAddOn(null)}
                  disabled={selectionLocked}
                  aria-pressed={isSelected}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-base font-medium disabled:cursor-not-allowed disabled:opacity-60"
                  // A ghost button: the brand border and text, filled with the gradient and white text on hover.
                  // No colour transition: the gradient can't fade, so fading the text alone hides it for a moment.
                  style={
                    hoveredAddOn === drug.id && !selectionLocked
                      ? {
                          border: '1px solid transparent',
                          background: `${brand.gradient} border-box`,
                          color: 'white',
                        }
                      : {
                          ...gradientBorder(brand, 'white'),
                          color: primary,
                        }
                  }
                >
                  {isSelected ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                  <span>
                    {isSelected ? copy.addOnAddedLabel : copy.addOnButtonLabel}
                  </span>
                </button>
              ) : (
              <button
                type="button"
                onClick={() => update(() => module.toggleOptionalDrug(drug.id))}
                disabled={selectionLocked}
                aria-pressed={isSelected}
                className={
                  isSelected
                    ? 'flex h-14 w-full items-center justify-center gap-3 rounded-full border bg-white px-6 text-lg font-medium text-gray-900 disabled:cursor-not-allowed disabled:opacity-60'
                    : darkButtonClass
                }
                style={
                  isSelected ? { borderColor: 'var(--color-gray-300)' } : darkButtonStyle
                }
              >
                <span>
                  {isSelected ? copy.addOnAddedLabel : copy.addOnButtonLabel}
                </span>
                <AccentDot icon={isSelected ? Check : Plus} brand={brand} />
              </button>
              )}
              {onePage && !isSelected && hasText(copy.addOnSkipLabel) ? (
                <button
                  type="button"
                  onClick={() => bringIntoView(nextStepTarget())}
                  className="mx-auto block text-base text-gray-900 underline underline-offset-4"
                >
                  {copy.addOnSkipLabel}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    ) : null;

  // A white band: edge to edge on phones, a rounded panel elsewhere.
  const bandClass = edge ? 'bg-white px-6' : 'rounded-[20px] bg-white px-5';
  const bandStyle = edge ? { marginInline: -16 } : undefined;

  // Your plan leaves for Shipping once every required medication group has a pick and a plan is chosen, and the
  // preferred medication lookup has settled: the pages after it no longer change the medication.
  const selectionIncomplete =
    !!module &&
    ((module.getDrugGroups?.() ?? []).some(
      (group: any) =>
        group.is_required &&
        group.drugs?.length &&
        !module.getDrugGroupSelection(group.id)?.length,
    ) ||
      ((module.getVariants?.() ?? []).length > 0 &&
        !module.getSelectedEmrVariantId?.()) ||
      planMissing);
  const continueToShipping = () => {
    if (locked || summaryPending) return;
    const missing =
      (module.getDrugGroups?.() ?? []).some(
        (group: any) =>
          group.is_required &&
          group.drugs?.length &&
          !module.getDrugGroupSelection(group.id)?.length,
      ) ||
      ((module.getVariants?.() ?? []).length > 0 &&
        !module.getSelectedEmrVariantId?.());
    if (!missing && planMissing) {
      setActionError(copy.planRequiredMessage);
      bringIntoView(planRef.current);
      return;
    }
    setActionError(missing ? stepCopy.selectionMissingMessage : '');
    if (!missing) survey.goToNextBlock();
  };

  const selectionContinue = (
    <div ref={continueRef} className="space-y-4">
      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
      {actionError ? (
        <InlineMessage tone="error">{actionError}</InlineMessage>
      ) : null}
      <div ref={floating ? setCompleteNode : undefined}>
        <PrimaryButton
          icon={ArrowRight}
          onClick={continueToShipping}
          disabled={locked || summaryPending}
          muted={selectionIncomplete}
          brand={brand}
        >
          {stepCopy.selectionContinueLabel}
        </PrimaryButton>
      </div>
    </div>
  );

  const benefitsSection = (
    <div className={cn(bandClass, 'space-y-6 py-8')} style={bandStyle}>
      {benefits.length > 0 ? (
        <div className="space-y-5">
          <h3 className={headingClass}>{benefitsTitle}</h3>
          <ul className="space-y-3">
            {benefits.map((benefit, index) => {
              const Icon = BENEFIT_ICONS[benefit.icon] ?? Check;
              return (
                <li
                  key={`${benefit.title}-${index}`}
                  className="flex items-start gap-3 text-[17px] leading-snug text-gray-900"
                >
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-gray-900"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="font-semibold">{benefit.title}</span>
                    {benefit.description ? ` ${benefit.description}` : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {step === 'selection' ? (
        selectionContinue
      ) : floating ? null : (
        // Where Complete My Order floats, it already takes the patient to checkout.
        <PrimaryButton icon={ArrowRight} onClick={jumpToCheckout} brand={brand}>
          {copy.checkoutJumpLabel}
        </PrimaryButton>
      )}
    </div>
  );

  const fieldId = (name: string) => `${fieldName}-${name}`;
  const shippingSection = (
    <div
      ref={shippingRef}
      className={cn(cardClass, 'space-y-4')}
      style={{ ...cardStyle, scrollMarginTop: basic ? 24 : 144 }}
    >
      <h3
        className={cn(
          headingClass,
          'border-b border-gray-200 pb-3',
        )}
      >
        {copy.shippingTitle}
      </h3>

      {contactFields.map((field) => (
        <div key={field.key} className="space-y-1">
          <label
            htmlFor={fieldId(field.key)}
            className={labelClass}
            style={labelTone}
          >
            {field.label}
          </label>
          <input
            id={fieldId(field.key)}
            type={field.key === 'email' ? 'email' : 'text'}
            autoComplete={field.autoComplete}
            value={contact?.[field.key] ?? ''}
            onChange={(event) => editContact(field.key, event.target.value)}
            disabled={selectionLocked}
            className={inputClass}
          />
        </div>
      ))}

      {savedAddressesLoading ? (
        <p className="text-base text-gray-600">
          {copy.savedAddressesLoadingText}
        </p>
      ) : null}
      {savedAddresses.length > 0 ? (
        <div
          className="space-y-2"
          role="radiogroup"
          aria-label={copy.savedAddressesLabel}
        >
          <p className={labelClass} style={labelTone}>
            {copy.savedAddressesLabel}
          </p>
          {savedAddresses.map((saved: any) => (
            <ChoiceRow
              key={saved.id}
              selected={selectedAddressId === String(saved.id)}
              onClick={() => {
                if (!locked) chooseSavedAddress(saved);
              }}
              disabled={locked}
              title={describeAddress(saved)}
              showImage={false}
              brand={brand}
              selectedLabel={copy.selectedLabel}
            />
          ))}
          <ChoiceRow
            selected={selectedAddressId === null}
            onClick={chooseNewAddress}
            disabled={locked}
            title={copy.newAddressLabel}
            showImage={false}
            brand={brand}
            selectedLabel={copy.selectedLabel}
          />
        </div>
      ) : null}

      <div className="space-y-1">
        <label
          htmlFor={fieldId('line1')}
          className={labelClass}
          style={labelTone}
        >
          {copy.streetLabel}
        </label>
        <input
          id={fieldId('line1')}
          name="address-line1"
          autoComplete="address-line1"
          value={address.line1}
          onChange={(event) => editAddress('line1', event.target.value)}
          placeholder={copy.streetPlaceholder}
          disabled={locked}
          className={inputClass}
        />
      </div>
      <div className="space-y-1">
        <label
          htmlFor={fieldId('line2')}
          className={labelClass}
          style={labelTone}
        >
          {copy.address2Label}
        </label>
        <input
          id={fieldId('line2')}
          name="address-line2"
          autoComplete="address-line2"
          value={address.line2}
          onChange={(event) => editAddress('line2', event.target.value)}
          placeholder={copy.address2Placeholder}
          disabled={locked}
          className={inputClass}
        />
      </div>
      <div className="space-y-1">
        <label
          htmlFor={fieldId('city')}
          className={labelClass}
          style={labelTone}
        >
          {copy.cityLabel}
        </label>
        <input
          id={fieldId('city')}
          name="address-level2"
          autoComplete="address-level2"
          value={address.city}
          onChange={(event) => editAddress('city', event.target.value)}
          placeholder={copy.cityPlaceholder}
          disabled={locked}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0 space-y-1">
          <label
            htmlFor={fieldId('state')}
            className={labelClass}
            style={labelTone}
          >
            {copy.stateLabel}
          </label>
          <div className="relative">
            <select
              id={fieldId('state')}
              name="address-level1"
              autoComplete="address-level1"
              value={address.state}
              onChange={(event) => editAddress('state', event.target.value)}
              disabled={locked}
              aria-invalid={!eligibility.valid}
              aria-describedby={
                eligibility.valid ? undefined : fieldId('state-error')
              }
              className={cn(inputClass, 'appearance-none pr-10')}
              // Core colours selects from --survey-text, so the empty state's placeholder grey goes inline.
              style={
                address.state ? undefined : { color: 'var(--color-gray-400)' }
              }
            >
              <option value="">{copy.statePlaceholder}</option>
              {US_STATES.map(([code, name]) => (
                <option key={code} value={code} className="text-gray-900">
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gray-600"
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="min-w-0 space-y-1">
          <label
            htmlFor={fieldId('zip')}
            className={labelClass}
            style={labelTone}
          >
            {copy.zipLabel}
          </label>
          <input
            id={fieldId('zip')}
            name="postal-code"
            autoComplete="postal-code"
            inputMode="numeric"
            value={address.zip}
            onChange={(event) =>
              // US ZIP: five digits only.
              editAddress('zip', event.target.value.replace(/\D/g, '').slice(0, 5))
            }
            maxLength={5}
            placeholder={copy.zipPlaceholder}
            disabled={locked}
            className={inputClass}
          />
        </div>
      </div>
      {eligibility.valid ? null : (
        <p
          id={fieldId('state-error')}
          className="text-base text-red-700"
          role="alert"
        >
          {ineligibleStateText(module, copy, address)}
        </p>
      )}
    </div>
  );

  // A prepaid plan pays like any other plan. A short status shows only while its price loads, fails or expires.
  const prepaidStatus =
    isPrepaid &&
    authToken &&
    !paymentComplete &&
    (quoteBusy || quoteError || !quoteIsLive(quote)) ? (
      <div className="space-y-2 text-base text-gray-900">
        {quoteError ? (
          <InlineMessage tone="error">{quoteError}</InlineMessage>
        ) : quoteBusy || !quote ? (
          <p className="flex items-center gap-2" style={secondaryTone}>
            <Loader2
              className="size-4 shrink-0 animate-spin"
              aria-hidden="true"
            />
            {copy.quoteLoadingMessage}
          </p>
        ) : (
          <p style={secondaryTone}>{copy.quoteRequiredMessage}</p>
        )}
        {quoteBusy || (!quote && !quoteError) ? null : (
          <button
            type="button"
            onClick={() => setQuoteRefresh((count) => count + 1)}
            disabled={selectionLocked}
            className="text-base underline underline-offset-4 disabled:opacity-50"
          >
            {copy.quoteRefreshLabel}
          </button>
        )}
      </div>
    ) : null;

  // The scroll margin clears the phone's sticky summary bar, which the basic look doesn't have.
  const paymentSection = (
    <div
      ref={paymentRef}
      className={cn(cardClass, 'space-y-4')}
      style={{ ...cardStyle, scrollMarginTop: basic ? 24 : 144 }}
    >
      <h3 className={headingClass}>{copy.paymentTitle}</h3>
      {hasText(copy.paymentNote) ? (
        <p className="text-base" style={subtitleStyle}>{copy.paymentNote}</p>
      ) : null}
      {prepaidStatus}
      {!Payment || !authToken || !module.merchant || !checkout ? (
        <InlineMessage>{copy.verificationRequiredMessage}</InlineMessage>
      ) : paymentComplete ? null : !quoteReady ? null : (
        <Payment
          key={`${authToken}:${checkout.signature}`}
          paymentElementLayout="tabs"
          embedded
          hideSubmitButton
          formRef={formRef}
          onCompleteChange={(complete: boolean) =>
            setCardIncomplete(!complete)
          }
          onProcessingChange={(next: boolean) => {
            if (!next && pendingPayment.current) {
              pendingPayment.current = false;
              paymentInFlight.current = false;
              setPending(false);
              releaseAfterUnmount();
            }
          }}
          amount={Math.round(checkout.displayAmount * 100)}
          currency="USD"
          merchantId={module.merchant.id}
          authToken={authToken}
          chargeMode={checkout.chargeMode}
          paymentTiming={
            isPaymentDeferred(module) ? 'final_submit' : undefined
          }
          authorizationPlanSlug={module.slug ?? undefined}
          authorizationVariantId={checkout.selection?.variantId ?? null}
          authorizationDrugSelections={checkout.selection?.drugSelection}
          {...(isPrepaid
            ? {
                billingCheckoutUuid: purchase?.checkout_uuid,
                authorizationAssignedPlanId: plan.id,
                authorizationCouponCode: prepaidCoupon || undefined,
              }
            : {})}
          beforeSubmit={() => {
            const cancel = () => {
              pendingPayment.current = false;
              continueAfterPayment.current = false;
              paymentInFlight.current = false;
              setPending(false);
              return false;
            };
            if (
              disabled ||
              busy.current ||
              couponBusyRef.current ||
              survey.isSubmitting
            )
              return cancel();
            const problem = checkoutError(module, copy, prepaid);
            if (problem) {
              setActionError(problem);
              return cancel();
            }
            if (
              checkoutState(module, purchase).signature !== checkout.signature
            ) {
              setActionError(copy.selectionChangedMessage);
              refresh();
              return cancel();
            }
            return true;
          }}
          onSuccess={(paymentMethodId: string, paymentIntentId?: string) => {
            try {
              const result = completePayment(
                module,
                copy,
                checkout.signature,
                prepaid,
                paymentMethodId,
                paymentIntentId,
              );
              emit(result);
              refresh();
              const continuation = continueAfterPayment.current;
              continueAfterPayment.current = false;
              pendingPayment.current = false;
              paymentInFlight.current = false;
              setPending(false);
              if (continuation) void finishOrder(result);
            } catch (caught) {
              pendingPayment.current = false;
              continueAfterPayment.current = false;
              paymentInFlight.current = false;
              setPending(false);
              releaseAfterUnmount();
              setActionError(
                caught instanceof Error && caught.message
                  ? caught.message
                  : copy.submitErrorMessage,
              );
            }
          }}
          onError={(message: string) => {
            pendingPayment.current = false;
            continueAfterPayment.current = false;
            paymentInFlight.current = false;
            setPending(false);
            releaseAfterUnmount();
            setCardError(message);
            setActionError(message);
          }}
          appearance={{
            variables: {
              colorPrimary: primary,
              colorText: textColor,
              colorTextPlaceholder: mix(textColor, 0.32, 'white'),
              fontFamily: theme.fonts?.body || theme.fonts?.primary,
              borderRadius: '12px',
            },
          }}
          submitButtonAppearance={{
            className: theme.button?.primary,
            text: copy.completeOrderLabel,
          }}
        />
      )}
    </div>
  );

  const completionSection = (
    <div className="space-y-4 px-6">
      {hasText(copy.cancelNote) ? (
        <p className="pt-2 text-center text-base text-gray-900">
          {copy.cancelNote}
        </p>
      ) : null}
      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
      {actionError && !(actionError === cardError && cardErrorShownAbove) ? (
        <InlineMessage tone="error">
          {actionError}
          {actionError === cardError && hasText(copy.paymentErrorHint)
            ? ` ${copy.paymentErrorHint}`
            : null}
        </InlineMessage>
      ) : null}
      {orderSubmitted ? (
        <InlineMessage tone="success">
          {copy.orderSuccessMessage}
        </InlineMessage>
      ) : null}
      {/* Core's submit returned but the platform hasn't confirmed the enrollment or left the page. The order has
          usually gone through by then, so point to the patient portal rather than offering a second submit. */}
      {submitStalled && paymentComplete && !orderSubmitted && !actionError ? (
        <div className="space-y-2">
          <InlineMessage tone="info">{copy.submitPendingMessage}</InlineMessage>
          {hasText(copy.portalLinkLabel) && hasText(copy.portalLinkUrl) ? (
            <a
              href={copy.portalLinkUrl}
              className="block w-full text-center text-base font-medium underline underline-offset-4"
            >
              {copy.portalLinkLabel}
            </a>
          ) : null}
        </div>
      ) : null}
      <div ref={floating ? setCompleteNode : undefined}>
        <PrimaryButton
          icon={Lock}
          onClick={() => nudgeThenComplete(false)}
          disabled={locked || orderSubmitted}
          busy={pending || survey.isSubmitting}
          muted={!orderReady || planMissing}
          brand={brand}
        >
          {pending || survey.isSubmitting
            ? copy.processingLabel
            : copy.completeOrderLabel}
        </PrimaryButton>
      </div>
      {footnotes.length > 0 ? (
        <div className="space-y-2">
          {footnotes.map((line, index) => (
            <p
              key={index}
              className="text-center text-[14px] leading-5 text-gray-500"
            >
              {line}
            </p>
          ))}
        </div>
      ) : null}
      {hasText(copy.securityNote) ? (
        <p className="text-center text-sm uppercase tracking-wide text-gray-500">
          {copy.securityNote}
        </p>
      ) : null}
      {hasText(copy.supportPhone) ? (
        <div className="space-y-1 pt-2 text-center">
          {hasText(copy.supportLabel) ? (
            <p className="text-lg text-gray-900">{copy.supportLabel}</p>
          ) : null}
          <a
            href={`tel:${copy.supportPhone.replace(/[^\d+]/g, '')}`}
            className="inline-flex items-center gap-2 text-lg text-gray-900 underline-offset-4 hover:underline"
          >
            <Phone className="size-4" aria-hidden="true" />
            {copy.supportPhone}
          </a>
        </div>
      ) : null}
    </div>
  );

  const continueToPayment = () => {
    if (!module || locked) return;
    syncPatientInfo();
    const problem = shippingError(module, copy);
    setActionError(problem ?? '');
    if (problem) return;
    // With the offer on this step, the first Continue to payment of the visit opens it; settling it goes on.
    if (openUpsell()) return;
    survey.goToNextBlock();
  };

  const shippingContinue = (
    <div className="space-y-4 px-6">
      {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}
      {actionError ? (
        <InlineMessage tone="error">{actionError}</InlineMessage>
      ) : null}
      <div ref={floating ? setCompleteNode : undefined}>
        <PrimaryButton
          icon={ArrowRight}
          onClick={continueToPayment}
          disabled={locked}
          muted={!module || shippingError(module, copy) !== null}
          brand={brand}
        >
          {stepCopy.shippingContinueLabel}
        </PrimaryButton>
      </div>
    </div>
  );

  // Payment shows where the order ships and goes back to Shipping to change it.
  const shippingAddress = module.getCheckoutAddress?.()?.address;
  const hasShippingAddress =
    hasText(shippingAddress?.line1) && hasText(shippingAddress?.zip);
  const addressLine = (
    <div
      className={cn(cardClass, 'flex items-start justify-between gap-3')}
      style={cardStyle}
    >
      <p
        className="min-w-0 text-base text-gray-900"
        style={hasShippingAddress ? undefined : secondaryTone}
        data-recording-mask
      >
        {hasShippingAddress
          ? fill(stepCopy.shipToTemplate, {
              address: describeAddress(shippingAddress),
            })
          : stepCopy.addressMissingMessage}
      </p>
      <button
        type="button"
        onClick={survey.goToPreviousBlock}
        disabled={locked || !survey.canGoBack}
        className="shrink-0 text-base text-gray-900 underline underline-offset-4 disabled:opacity-50"
      >
        {hasShippingAddress
          ? stepCopy.editAddressLabel
          : stepCopy.addressMissingLabel}
      </button>
    </div>
  );

  const crumbed = hasText(copy.breadcrumbRoot) && step !== 'selection';
  const crumbTitle = crumbed ? (
    <div className="space-y-1">
      <h1 className={pageTitleClass}>
        <span style={subtitleStyle}>{copy.breadcrumbRoot}</span>
        <ChevronRight
          className="mx-1 inline size-5 align-[-2px]"
          style={subtitleStyle}
          aria-hidden="true"
        />
        {headerTitle}
      </h1>
      {hasText(copy.checkoutSubtitle) ? (
        <p className="text-base" style={subtitleStyle}>{copy.checkoutSubtitle}</p>
      ) : null}
    </div>
  ) : null;

  const checkoutHeading = crumbed ? null : (
    <div className="space-y-1">
      <h2 className={headingClass}>{copy.checkoutTitle}</h2>
      {hasText(copy.checkoutSubtitle) ? (
        <p className="text-base" style={subtitleStyle}>{copy.checkoutSubtitle}</p>
      ) : null}
    </div>
  );

  // Bask's order: the treatment, what's included, the plan with its total, the add-on, the discount, then payment.
  // While the in-page Complete My Order is off screen, a copy floats at the bottom of the screen, at every width. Off
  // when the block's floatingCompleteButton setting is false.
  const floatingBar =
    !barShown ? null : (
    <div
      style={{
        position: 'fixed',
        insetInline: 0,
        bottom: 0,
        zIndex: 40,
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
        // See-through: the page shows under the bar and only the button takes taps.
        pointerEvents: 'none',
      }}
    >
      <div
        className={wide && barBox ? undefined : 'mx-auto'}
        style={{
          pointerEvents: 'auto',
          borderRadius: 9999,
          ...softShadow('0 8px 24px', 0.18),
          // On desktop the bar sits over the in-page button's column, not the middle of the page.
          ...(wide && barBox
            ? { marginLeft: barBox.left - 16, width: barBox.width }
            : { maxWidth: 560 }),
        }}
      >
        {/* The bar holds only the button; the agreement stays under the card. */}
        {continuing ? (
          <PrimaryButton
            icon={ArrowRight}
            onClick={step === 'selection' ? continueToShipping : continueToPayment}
            disabled={locked || (step === 'selection' && summaryPending)}
            muted={
              step === 'selection'
                ? selectionIncomplete
                : !module || shippingError(module, copy) !== null
            }
            brand={brand}
          >
            {step === 'selection'
              ? stepCopy.selectionContinueLabel
              : stepCopy.shippingContinueLabel}
          </PrimaryButton>
        ) : (
          <PrimaryButton
            icon={Lock}
            onClick={() => nudgeThenComplete(true)}
            disabled={locked}
            busy={pending || survey.isSubmitting}
            muted={!orderReady || planMissing}
            brand={brand}
          >
            {pending || survey.isSubmitting
              ? copy.processingLabel
              : copy.completeOrderLabel}
          </PrimaryButton>
        )}
      </div>
    </div>
    );

  const basicHeading = (title: string, subtitle: string) => (
    <div className="space-y-1">
      <h1 className={pageTitleClass}>
        {title}
      </h1>
      {hasText(subtitle) ? (
        <p className="text-base" style={subtitleStyle}>{subtitle}</p>
      ) : null}
    </div>
  );

  const basicBenefits =
    benefits.length > 0 ? (
      <div className={cn(cardClass, 'space-y-4')} style={cardStyle}>
        <h3 className={headingClass}>{benefitsTitle}</h3>
        <ul className="space-y-3">
          {benefits.map((benefit, index) => (
            <li
              key={`${benefit.title}-${index}`}
              className="flex items-start gap-3 text-base leading-snug text-gray-900"
            >
              <Check
                className="mt-0.5 size-5 shrink-0"
                style={{ color: primary }}
                aria-hidden="true"
              />
              <span>
                <span className="font-semibold">{benefit.title}</span>
                {benefit.description ? ` ${benefit.description}` : null}
              </span>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  const basicDiscount = (
  <div className={cn(cardClass, 'space-y-3')} style={cardStyle}>
    <h3 className={headingClass}>
      {copy.discountTitle}
    </h3>
    {pricing.couponCode ? (
      <div className="flex items-center justify-between gap-3 text-base">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-gray-600">
          <span>
            {fill(copy.discountLineTemplate, { code: pricing.couponCode })}
          </span>
          <button
            type="button"
            onClick={removeCoupon}
            disabled={selectionLocked}
            className="inline-flex items-center gap-1 underline underline-offset-4 disabled:opacity-50"
          >
            <X className="size-3.5" aria-hidden="true" />
            {copy.changeCouponLabel}
          </button>
        </span>
        <span
          className="shrink-0"
          style={{
            color: theme.colors?.success || themes.default.colors.success,
          }}
        >
          - {formatMoney(pricing.discount, true)}
        </span>
      </div>
    ) : (
      discountField
    )}
  </div>
  );

  const basicCheckout = (
  <section
    ref={(node) => {
      checkoutRef.current = node;
    }}
    className="space-y-4"
    style={{ scrollMarginTop: 24 }}
  >
    {hasShippingAddress ? null : addressLine}
    {paymentSection}
    {completionSection}
  </section>
  );

  // The page after Your plan and Shipping: the address, a recap of the picks with a link back to change them, then
  // payment. The recap is the order summary, which also holds the discount field and the totals.
  const choicesPageIndex = (survey.surveyData?.rootNode?.items ?? []).findIndex(
    (item: any) => Boolean(findBlock(item, 'checkoutSelection')),
  );
  const basicRecap = (
    <div className={cn(cardClass, 'space-y-4')} style={cardStyle}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={headingClass}>
          {stepCopy.orderRecapTitle}
        </h3>
        {choicesPageIndex >= 0 && choicesPageIndex < survey.currentPage ? (
          <button
            type="button"
            onClick={() => survey.goToPage(choicesPageIndex)}
            disabled={locked}
            className="shrink-0 text-base text-gray-900 underline underline-offset-4 disabled:opacity-50"
          >
            {stepCopy.changeChoicesLabel}
          </button>
        ) : null}
      </div>
      {orderSummary}
    </div>
  );

  // Bask's order: the treatment, what's included, the plan with its total, the add-on, the discount, then payment.
  // With a Your plan page, Your plan ends at the add-ons and Payment starts at the address.
  const basicColumn = (
    <div
      className="mx-auto w-full min-w-0 space-y-6"
      style={{ maxWidth: 560, ...(edge ? { paddingInline: 16 } : {}) }}
    >
      {choicesShown ? (
        <>
          {basicHeading(copy.personalizeTitle, copy.personalizeSubtitle)}
          {hasText(preferredMessage) ? (
            <InlineMessage>{preferredMessage}</InlineMessage>
          ) : null}
          {medicationSection}
          {medications.length > 0 ? null : basicBenefits}
          {planSection}
          {summaryPending ? null : totalBand}
          {addOnSection}
          {step === 'selection' ? (
            selectionContinue
          ) : (
            <>
              {basicDiscount}
              {basicCheckout}
            </>
          )}
        </>
      ) : (
        <>
          {basicHeading(copy.checkoutTitle, copy.checkoutSubtitle)}
          {/* Without an address, the checkout section shows the missing-address line itself. */}
          {hasShippingAddress ? addressLine : null}
          {basicRecap}
          {basicCheckout}
        </>
      )}
      {floatingBar}
    </div>
  );

  const formColumn = (
    <div
      className="min-w-0 space-y-6"
      style={edge ? { paddingInline: 16 } : undefined}
    >
      {crumbTitle ??
        (wide ? (
          <h1 className={pageTitleClass}>
            {headerTitle}
          </h1>
        ) : null)}

      {step === 'shipping' ? (
        <section className="space-y-4">
          {checkoutHeading}
          {shippingSection}
          {shippingContinue}
        </section>
      ) : (
        <>
          {choicesShown ? (
            <section className="space-y-4">
              <div className="space-y-1">
                <h2 className={headingClass}>
                  {copy.personalizeTitle}
                </h2>
                {hasText(copy.personalizeSubtitle) ? (
                  <p className="text-base" style={subtitleStyle}>
                    {copy.personalizeSubtitle}
                  </p>
                ) : null}
              </div>
              {/* InlineMessage is a status region, so the recommendation is announced when it arrives. */}
              {hasText(preferredMessage) ? (
                <InlineMessage>{preferredMessage}</InlineMessage>
              ) : null}
              {medicationSection}
              {planSection}
              {addOnSection}
            </section>
          ) : null}

          {choicesShown ? benefitsSection : null}

          {step === 'selection' ? null : (
            <section
              ref={(node) => {
                checkoutRef.current = node;
              }}
              className="scroll-mt-36 space-y-4"
            >
              {step === 'payment' ? addressLine : null}
              {checkoutHeading}
              {step === 'payment' ? null : shippingSection}
              {paymentSection}
              {completionSection}
            </section>
          )}
        </>
      )}
    </div>
  );

  return (
    <div
      ref={setRootRef}
      className="relative w-full min-w-0 text-gray-900"
      // The design sets everything in the theme's heading face (DM Sans for Ivy).
      style={{
        ...neutralVars(textColor),
        fontFamily: theme.fonts?.heading || undefined,
        marginInline: edge ? -edge : undefined,
        width: edge ? `calc(100% + ${edge * 2}px)` : undefined,
      }}
    >
      {upsellModal}
      {/* formColumn keeps the same parent and position in both layouts, so a resize never remounts the card form. */}
      {basic ? (
        basicColumn
      ) : (
      <div
        className={wide ? 'grid items-start gap-8' : 'space-y-6'}
        style={
          wide ? { gridTemplateColumns: 'minmax(0, 1fr) 320px' } : undefined
        }
      >
        {wide ? null : (
          <div
            ref={summaryRef}
            className={cn(
              'sticky top-0 z-30 bg-white px-4',
              !summaryOpen && 'border-b border-gray-200',
              !edge && 'rounded-[20px]',
            )}
          >
            {crumbed ? (
              summaryBar
            ) : (
              <>
                <h1
                  className={cn(
                    headingClass,
                    'pb-4 pt-6',
                  )}
                >
                  {headerTitle}
                </h1>
                <div className="border-t border-gray-200">{summaryBar}</div>
              </>
            )}
            {/* The open summary drops over the page rather than pushing it down. */}
            {summaryOpen ? (
              <div
                id={`${fieldName}-order-summary`}
                className="absolute inset-x-0 top-full max-h-[70vh] overflow-y-auto bg-white px-4 pb-4"
                style={{
                  ...softShadow('0 24px 24px -12px', 0.1),
                  borderBottomLeftRadius: 24,
                  borderBottomRightRadius: 24,
                }}
              >
                {orderSummary}
              </div>
            ) : null}
          </div>
        )}
        {summaryOpen && !wide ? (
          <div
            className="absolute inset-0 z-20 backdrop-blur-sm"
            style={{ backgroundColor: withAlpha('var(--color-gray-50)', 0.4) }}
            onClick={() => setSummaryOpen(false)}
            aria-hidden="true"
          />
        ) : null}
        {formColumn}
        {floatingBar}
        {wide ? (
          <aside
            className={cn(cardClass, 'sticky top-6 space-y-4 p-5')}
            style={cardStyle}
            aria-label={copy.summaryToggleLabel}
          >
            <h2 className={cn(headingClass, 'text-base leading-5 font-medium')}>
              {copy.summaryToggleLabel}
            </h2>
            <div id={`${fieldName}-order-summary`}>{orderSummary}</div>
          </aside>
        ) : null}
      </div>
      )}
    </div>
  );
});

CheckoutRenderer.displayName = 'CheckoutRenderer';

const CheckoutPaymentItem: React.FC<ContentBlockItemProps> = ({ data }) => {
  const copy = readCopy(data);

  return (
    <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-4 text-gray-900">
      <p className="font-medium">{copy.personalizeTitle}</p>
      <p className="text-sm text-gray-500">
        {[
          copy.medicationTitle,
          copy.planTitle,
          copy.addOnsTitle,
          copy.paymentTitle,
        ].join(' · ')}
      </p>
      <div className="rounded-full bg-gray-900 py-2 text-center text-sm text-white">
        {copy.completeOrderLabel}
      </div>
    </div>
  );
};

const CheckoutPaymentPreview: React.FC = () => (
  <div className="flex w-full items-center justify-center py-1">
    <div className="w-4/5 space-y-1 rounded-md border bg-gray-50 p-2 text-xs text-gray-500">
      <div>Medication · Plan · Payment</div>
      <div className="rounded-full bg-gray-900 py-0.5 text-center text-white">
        Complete order
      </div>
    </div>
  </div>
);

// ============================================================================
// Block definition
// ============================================================================

// Page 2 of the two-page checkout. It stores the same payment result as the single-page checkout, under the same
// default field name, so the enrollment receives the same payload.
// The portal's Validate Code reads `type` from the source text, so it must be a string literal here.
export const CheckoutPaymentBlock: BlockDefinition = {
  type: 'checkoutPayment',
  name: 'Nelson – Checkout: Payment',
  description:
    'Two-page checkout, page 2: medication, delivery plan, add-ons and payment',
  icon: <CreditCard className="h-4 w-4" />,
  defaultData: {
    type: 'checkoutPayment',
    fieldName: CHECKOUT_FIELD_NAME,
    label: 'Payment',
    required: true,
    showContinueButton: false,
    autoContinueOnSelect: false,
    isEndBlock: false,
    showDrugImages: true,
    showTitrationOptions: true,
    floatingCompleteButton: true,
    benefits: DEFAULT_BENEFITS,
    disclaimers: [],
    preferredMedicationRules: DEFAULT_PREFERRED_MEDICATION_RULES,
    ...COPY_DEFAULTS,
    ...STEP_COPY_DEFAULTS,
  },
  renderItem: (props) => <CheckoutPaymentItem {...props} />,
  renderFormFields: (props) => (
    <CheckoutBuilderForm {...props} step="payment" />
  ),
  renderPreview: () => <CheckoutPaymentPreview />,
  renderBlock: (props) => <CheckoutRenderer {...props} step="payment" />,
  validate: (data: BlockData) =>
    data.fieldName ? null : 'Field name is required',
  // The checkout signature needs the enrollment module, so the renderer re-checks it and resets stale values.
  validateValue: (value: any, data: BlockData) =>
    value?.complete === true && value.paymentMethodId
      ? null
      : readCopy(data).paymentRequiredMessage,
};

export default CheckoutPaymentBlock;