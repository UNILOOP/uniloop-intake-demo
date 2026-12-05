/* eslint-disable @typescript-eslint/no-explicit-any */
import { cn } from '@/packages/survey-form-package/src/lib/utils';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  Pill,
  Plus,
  X,
} from 'lucide-react';
import React from 'react';
import {
  fill,
  hasText,
  mix,
} from './pricing';
import {
  darkButtonClass,
  darkButtonStyle,
  ink,
  medicationNameClass,
  optionRadius,
  secondaryTone,
  softShadow,
  tileStyle,
  type Brand,
} from './styles';
import { useEffect, useState } from 'react';

// A 1px gradient border around an opaque fill, with an optional tint layered on top.
export const gradientBorder = (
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

export const GradientText: React.FC<{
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

export const AccentDot: React.FC<{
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
export const mutedButtonStyle: React.CSSProperties = {
  backgroundColor: mix(ink, 0.14, 'white'),
  color: mix(ink, 0.45, 'white'),
};
export const mutedDotStyle: React.CSSProperties = {
  backgroundColor: mix(ink, 0.24, 'white'),
};

export const PrimaryButton: React.FC<{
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
export const TILE_SIZES = { lg: 96, md: 80, sm: 40 } as const;

export const MediaTile: React.FC<{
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
export const MEDICATION_ROW_CSS = `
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

export const DetailTable: React.FC<{ rows: [string, string][] }> = ({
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

export const DrawerToggle: React.FC<{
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
export const RadioMark: React.FC<{ selected: boolean; brand: Brand }> = ({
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

export const ChoiceRow: React.FC<{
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

export const InlineMessage: React.FC<{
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
export type UpsellLook = 'off' | 'popup' | 'slideup';

export interface UpsellOffer {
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
export const UpsellModal: React.FC<{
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
            <p className={medicationNameClass}>{offer.name}</p>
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
