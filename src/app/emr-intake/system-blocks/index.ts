import type { BlockDefinition } from '@/packages/survey-form-package/src/types';
import { registerBlock } from '@/packages/survey-form-package/src/blocks';
import { PatientInformationBlock } from './PatientInformationBlock';
import { IvyBmiInformationBlock } from './BmiInformationBlock';
import { IvyGenderInformationBlock } from './GenderInformationBlock';
import { IvyDobInformationBlock } from './DobInformationBlock';
import { CheckoutSelectionBlock } from './CheckoutSelectionBlock';
import { CheckoutShippingBlock } from './CheckoutShippingBlock';
import { CheckoutPaymentBlock } from './CheckoutPaymentBlock';

/**
 * The only system blocks an EMR enrollment needs, in flow order. Sources are the
 * live Ivy Rx portal blocks; each keeps its portal type, so plans whose forms use
 * these types render with this code instead of the portal build.
 *
 * - Intake: patientInformation (contact details, patient auth)
 * - Onboarding: ivyBmiInformation, ivyGenderInformation, ivyDobInformation
 * - Checkout: checkoutSelection (drug, variant and delivery plan, add-ons),
 *   checkoutShippingWithSearch (address with search, shipping),
 *   checkoutPayment (summary, coupon, card, complete order)
 */
export const EmrSystemBlocks: BlockDefinition[] = [
  PatientInformationBlock,
  IvyBmiInformationBlock,
  IvyGenderInformationBlock,
  IvyDobInformationBlock,
  CheckoutSelectionBlock,
  CheckoutShippingBlock,
  CheckoutPaymentBlock,
];

export const getSystemBlocks = () => {
  EmrSystemBlocks.forEach((block) => registerBlock(block));
  return EmrSystemBlocks;
};
