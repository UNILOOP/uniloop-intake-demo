/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Copy } from './copy';

export type EnrollmentModule = any;

// ============================================================================
// Formatting and data helpers
// ============================================================================

// The first three digits of a US ZIP give its state (USPS prefixes). Territory and military
// prefixes (PR, VI, GU, APO/FPO) are left out on purpose: those ZIPs are not checked.
export const ZIP3_STATES: [number, number, string][] = [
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
export const ZIP_EXTRA_STATES: Record<string, string[]> = {
  '03579': ['ME'], '06390': ['NY'], '20588': ['MD'], '42223': ['TN'], '57724': ['MT'], '59221': ['ND'],
  '63673': ['IL'], '71749': ['LA'], '73949': ['TX'], '75502': ['AR'], '79837': ['NM'],
  '81137': ['NM'], '82082': ['NE'], '83414': ['WY'], '84536': ['AZ'], '86044': ['UT'],
  '86514': ['UT', 'NM'], '86515': ['NM'], '87328': ['AZ'], '88063': ['TX'], '89439': ['CA'],
  '97635': ['CA'], '99362': ['OR'],
};

// The states a ZIP belongs to; empty when the ZIP isn't checked.
export const zipStates = (zip: string | null | undefined): string[] => {
  const five = String(zip ?? '').trim().slice(0, 5);
  if (!/^\d{5}$/.test(five)) return [];
  const prefix = Number(five.slice(0, 3));
  const base = ZIP3_STATES.filter(([from, to]) => prefix >= from && prefix <= to).map(
    ([, , state]) => state,
  );
  return base.length ? [...base, ...(ZIP_EXTRA_STATES[five] ?? [])] : [];
};

export const stateName = (code: string): string =>
  US_STATES.find(([value]) => value === code)?.[1] ?? code;

// "Unfortunately, GLP-1 Weight Loss can't be prescribed in Texas." Tokens {plan} and {state}.
export const ineligibleStateText = (module: any, copy: Copy, address: any): string =>
  fill(copy.ineligibleStateMessage, {
    plan: String(module?.plan?.name ?? '').trim() || 'this plan',
    state: address?.state ? stateName(address.state) : 'your state',
  });

// "ZIP 27601 is in North Carolina, not Arizona." when the ZIP and the State disagree.
export const zipStateError = (address: any, copy: Copy): string | null => {
  const states = zipStates(address?.zip);
  const picked = String(address?.state ?? '').trim().toUpperCase();
  if (!states.length || !picked || states.includes(picked)) return null;
  return fill(copy.zipStateMismatchMessage, {
    zip: String(address.zip).trim().slice(0, 5),
    zipState: stateName(states[0]),
    state: stateName(picked),
  });
};

export const US_STATES: [string, string][] = [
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
export const optionPriceAside = (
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

export const formatMoney = (amount: number, exact = false): string => {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: exact || value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
};

export const fill = (
  template: string,
  tokens: Record<string, string | number | null | undefined>,
): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in tokens ? String(tokens[key] ?? '') : match,
  );

export const hasText = (value: unknown): boolean =>
  typeof value === 'string' && value.trim() !== '';

export const dataObject = (value: unknown): Record<string, any> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};

export const capitalize = (value: unknown): string => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? text[0].toUpperCase() + text.slice(1) : '';
};

export const expandHex = (color: string): string | null => {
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
export const mix = (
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

export const withAlpha = (color: string, alpha: number): string =>
  `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;

export const getPrimaryPhoto = (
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

export const getDrugImage = (drug: any): string | null =>
  getPrimaryPhoto(drug?.merchant_drug?.photos);

export const getPhaseImage = (phase: any, drug: any): string | null =>
  getPrimaryPhoto(phase?.local_merchant_drug?.photos) ?? getDrugImage(drug);

export const getPhaseDrugName = (phase: any, drug: any): string =>
  phase?.local_merchant_drug?.display_name ||
  phase?.drug_name ||
  drug?.drug_name ||
  'Medication';

// Plans store a strength as "10 mg", "10mg" or a bare "10"; a bare number takes the unit from the drug's name
// ("... 10 mg") or its dosage unit.
export const DOSE_UNIT_PATTERN = '(mg|mcg|µg|ml|iu|units?)';

export const doseText = (strength: unknown, phase: any, drug: any): string => {
  const value = String(strength ?? '').trim();
  // "10mg" and "10 mg" read the same; keep one space between the number and its unit.
  const withUnit = value.match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${DOSE_UNIT_PATTERN}$`, 'i'));
  if (withUnit) return `${withUnit[1]} ${withUnit[2]}`;
  if (!/^\d+(\.\d+)?$/.test(value)) return value;
  const number = value.replace('.', '\\.');
  const inName = new RegExp(`(?:^|[^\\d.])${number}\\s*${DOSE_UNIT_PATTERN}\\b`, 'i');
  for (const name of [getPhaseDrugName(phase, drug), phase?.drug_name, drug?.drug_name]) {
    const match = typeof name === 'string' ? name.match(inName) : null;
    if (match) return `${value} ${match[1]}`;
  }
  const unit = String(drug?.dosage_unit ?? '').trim();
  if (new RegExp(`^${DOSE_UNIT_PATTERN}$`, 'i').test(unit)) return `${value} ${unit}`;
  // A cycle named after another strength still shares its drug's unit.
  const anyUnit = new RegExp(`\\d\\s*${DOSE_UNIT_PATTERN}\\b`, 'i');
  const named = [phase?.drug_name, drug?.drug_name].find((name) => typeof name === 'string' && anyUnit.test(name));
  const found = named?.match(anyUnit)?.[1];
  return found ? `${value} ${found}` : value;
};

export const getActivePhases = (drug: any): any[] =>
  drug?.has_phases
    ? (drug?.phases ?? []).filter((phase: any) => phase?.is_active)
    : [];

export const getSelectedPhase = (
  drug: any,
  phaseId: string | null,
): any | null =>
  phaseId
    ? (getActivePhases(drug).find((phase: any) => phase.id === phaseId) ?? null)
    : null;

export const phaseCycleLabel = (copy: Copy, phase: any): string => {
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

export const getAddOnUnitPrice = (
  drug: any,
  phaseId: string | null,
): number => {
  const phase = getSelectedPhase(drug, phaseId);
  if (phase?.add_on_price != null) {
    return Number(phase.add_on_price) || 0;
  }

  return Number(drug?.add_on_price ?? 0) || 0;
};

export const describeAddress = (address: any): string =>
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
export interface BillingPurchase {
  checkout_uuid: string;
  quote: any;
}

export interface PrepaidState {
  purchase: BillingPurchase | null;
}

// Prepaid plans need the quote and checkout calls, which only the EMR enrollment utils provide.
export const supportsPrepaid = (
  module: EnrollmentModule | undefined,
): boolean =>
  typeof module?.quoteBillingOption === 'function' &&
  typeof module?.cancelBillingCheckout === 'function' &&
  typeof module?.getSelectedEmrBillingOptionId === 'function';

export const selectedBillingOptionId = (
  module: EnrollmentModule,
): number | null =>
  supportsPrepaid(module)
    ? (module.getSelectedEmrBillingOptionId() ?? null)
    : null;

export const findBillingOption = (
  module: EnrollmentModule,
  id: number | null,
): any | null =>
  id == null
    ? null
    : ((module.plan?.billing_options ?? []).find(
        (option: any) => option.id === id && option.is_active !== false,
      ) ?? null);

export const quoteIsLive = (quote: any): boolean =>
  Boolean(quote && Number(quote.expires_at) > Date.now() / 1000);

// Prepaid amounts come from the quote. Until it arrives, the plan card's price stands in and payment waits. The base
// price leaves out the medication, so the summary would jump when the quote lands.
export const prepaidAmounts = (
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
  // A code checked on a page before Payment shows its discount until Payment's quote prices it.
  const coupon = dataObject(module.getCheckoutCouponData?.());
  const discount = coupon.couponCode
    ? Math.min(subtotal, Math.max(0, Number(coupon.discountAmount ?? 0)))
    : 0;
  return {
    option,
    quote: null,
    subtotal,
    discount,
    total: subtotal - discount,
    couponCode: coupon.couponCode ? String(coupon.couponCode) : '',
  };
};

export const checkoutPricing = (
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
export const invalidateCoupon = (module: EnrollmentModule): void => {
  if (dataObject(module.getCheckoutCouponData?.()).couponCode) {
    module.setCheckoutCouponData?.(null);
  }
};

export const stableCheckoutValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stableCheckoutValue);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, stableCheckoutValue(entry)]),
    );
  return value;
};

export const checkoutState = (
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

export const getAuthToken = (
  module: EnrollmentModule | undefined,
): string | null =>
  module?.isEmr && module.isTokenValidated?.()
    ? (module.getPatientAuthToken?.() ?? null)
    : null;

// The plan's billing can collect payment at enrollment submission: the payment form then only saves the card, and the
// platform places the hold or charge at final submit from the checkout data.
export const isPaymentDeferred = (module: EnrollmentModule | undefined): boolean =>
  module?.isPaymentDeferred?.() === true;

export const isPaymentComplete = (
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
export const shippingError = (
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

export const checkoutError = (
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
export const billingDraft = (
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

export const completePayment = (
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

export interface PlanChoice {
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
  // Choices of one plan in different pack sizes share a group; a plan without packs is a group of its own.
  group: string;
  groupName: string;
  // "12 tablets" when the plan comes in pack sizes; empty otherwise.
  packLabel: string;
  packQuantity: number;
  // The plan's default pack, picked first when the patient picks the plan.
  packDefault: boolean;
}

export interface PlanGroup {
  key: string;
  name: string;
  hasPacks: boolean;
  choices: PlanChoice[];
  // The cheapest pack, whose price the plan shows.
  starting: PlanChoice;
  recommended: boolean;
  savings: number;
}

// A plan's pack size from its EMR variant ("12 tablets"), or empty when the plan has no packs.
export const packText = (variant: any): string => {
  const quantity = Number(variant?.pack_quantity);
  if (!variant?.uniemr_pack_id || !Number.isFinite(quantity) || quantity <= 0)
    return '';
  return [String(quantity), variant.pack_quantity_unit].filter(hasText).join(' ');
};

// The plan choices as the patient picks them: one entry per plan, its packs inside, in the order the plans come.
export const planGroups = (choices: PlanChoice[]): PlanGroup[] => {
  const groups = new Map<string, PlanGroup>();
  for (const choice of choices) {
    const group = groups.get(choice.group) ?? {
      key: choice.group,
      name: choice.groupName,
      hasPacks: Boolean(choice.packLabel),
      choices: [],
      starting: choice,
      recommended: false,
      savings: 0,
    };
    group.choices.push(choice);
    if (choice.displayPrice < group.starting.displayPrice) group.starting = choice;
    group.recommended ||= choice.recommended;
    group.savings = Math.max(group.savings, choice.savings);
    groups.set(choice.group, group);
  }
  return Array.from(groups.values(), (group) => ({
    ...group,
    choices: [...group.choices].sort((a, b) => a.packQuantity - b.packQuantity),
  }));
};

// The plan names the block shows in place of the plan's own, from "Old=New" pairs separated by commas or new lines.
export const renamePlan = (name: string, names: string): string => {
  for (const pair of names.split(/[,\n]/)) {
    const [from, to] = pair.split('=').map((part) => part.trim());
    if (from && to && from.toLowerCase() === name.trim().toLowerCase())
      return to;
  }
  return name;
};

export const choiceKey = (variantId: string, billingOptionId: number | null) =>
  billingOptionId == null
    ? `per_refill:${variantId}`
    : `prepaid:${billingOptionId}`;

// Per-unit add-ons for the chosen medications, as the platform adds them to a variant that has its own price.
export const medicationAddOnPerUnit = (module: EnrollmentModule): number => {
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
export const weeklyDoseIntervalDays = (frequency: unknown): number => {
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
export const dosesPerRefill = (module: EnrollmentModule): number => {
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
export const planChoices = (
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
  // Savings compare plans of the same pack size per month: a 36-tablet Quarterly against a 12-tablet Monthly.
  const perMonthPack = (choice: any): string => {
    const quantity = packText(choice.variant) ? Number(choice.variant.pack_quantity) : 0;
    return quantity && months(choice) ? String(Math.round((quantity / months(choice)) * 100)) : '';
  };
  const monthlyBaseline = (choice: any): number =>
    Math.max(
      0,
      ...choices
        .filter(
          (other) =>
            other.billingOptionId == null &&
            months(other) > 0 &&
            perMonthPack(other) === perMonthPack(choice),
        )
        .map((other) => listPrice(other) / months(other)),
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
          Math.round(monthlyBaseline(choice)) -
            Math.round(listPrice(choice) / duration),
        )
      : 0;
    const option = billingOption(choice);
    const pack = packText(choice.variant);
    const planName = renamePlan(
      (pack && choice.variant?.uniemr_variant_name) ||
        choice.label ||
        module.getVariantLabel?.(choice.variant) ||
        '',
      copy.planNames,
    );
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
      group: pack
        ? JSON.stringify([
            choice.variant?.uniemr_variant_id ?? choice.variantId,
            prepaid ? [choice.label, choice.supplyCount, choice.renewalPolicy] : null,
          ])
        : choice.key,
      groupName: pack && prepaid ? `${planName} · ${choice.label}` : planName,
      packLabel: pack,
      packQuantity: pack ? Number(choice.variant.pack_quantity) : 0,
      packDefault: Boolean(
        pack &&
          (choice.variant?.pack_options ?? []).some(
            (option: any) =>
              option?.is_default && option.id === choice.variant.uniemr_pack_id,
          ),
      ),
    };
  });
};

// Profile fields first, then any non-empty checkout draft values on top.
export const patientContact = (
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
export const hasPatientContact = (
  info: Record<string, any> | null | undefined,
): boolean =>
  hasText(info?.first_name) &&
  hasText(info?.last_name) &&
  hasText(info?.email) &&
  hasText(info?.phone);

export interface AddressDraft {
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export const toAddressDraft = (address: any): AddressDraft => ({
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
export const normalizeAnswer = (value: unknown): string =>
  String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// A selectable box stores a string, an array of strings, or an option object with a label or value.
export const answerTexts = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.flatMap(answerTexts);
  if (value && typeof value === 'object') {
    const option = value as Record<string, unknown>;
    return [option.label, option.value].flatMap(answerTexts);
  }
  return hasText(value) ? [normalizeAnswer(value)] : [];
};

// The first rule whose field holds its answer names the medication; a later answer to the same field never wins.
export const matchPreferredMedication = (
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
export const findPreferredDrug = (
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
export const counterpartDrugs = (drugs: any[], current: any): any[] => {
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
