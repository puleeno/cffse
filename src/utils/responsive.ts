import type { Breakpoint, ResponsiveObject, ResponsiveValue } from '../types/site';

export const BREAKPOINTS: Breakpoint[] = ['mobile', 'tablet', 'desktop', 'ultrawide'];

export const BREAKPOINT_LABELS: Record<Breakpoint, string> = {
  mobile: 'Mobile',
  tablet: 'Tablet',
  desktop: 'Desktop',
  ultrawide: 'Ultrawide',
};

export const BREAKPOINT_WIDTH_HINT: Record<Breakpoint, string> = {
  mobile: '390px',
  tablet: '768px',
  desktop: '1160px',
  ultrawide: '1440px',
};

export function isResponsiveObject<T>(val: ResponsiveValue<T>): val is ResponsiveObject<T> {
  return (
    typeof val === 'object' &&
    val !== null &&
    'linked' in val &&
    'values' in val &&
    typeof (val as ResponsiveObject<T>).values === 'object'
  );
}

export function createResponsive<T>(value: T): ResponsiveObject<T> {
  return {
    linked: true,
    values: {
      mobile: value,
      tablet: value,
      desktop: value,
      ultrawide: value,
    },
  };
}

export function normalizeResponsive<T>(val: ResponsiveValue<T>): ResponsiveObject<T> {
  if (isResponsiveObject(val)) {
    return {
      linked: Boolean(val.linked),
      values: {
        mobile: val.values.mobile,
        tablet: val.values.tablet,
        desktop: val.values.desktop,
        ultrawide: val.values.ultrawide,
      },
    };
  }
  return createResponsive(val);
}

export function resolveResponsive<T>(val: ResponsiveValue<T>, breakpoint: Breakpoint): T {
  if (isResponsiveObject(val)) {
    return val.values[breakpoint] ?? val.values.desktop ?? val.values.mobile;
  }
  return val;
}

export function isResponsiveLinked<T>(val: ResponsiveValue<T>): boolean {
  if (!isResponsiveObject(val)) return true;
  return val.linked;
}

export function hasCustomBreakpoints<T>(val: ResponsiveValue<T>): boolean {
  if (!isResponsiveObject(val) || val.linked) return false;
  const first = val.values.desktop;
  return BREAKPOINTS.some((bp) => val.values[bp] !== first);
}

export function updateResponsive<T>(
  current: ResponsiveValue<T>,
  breakpoint: Breakpoint,
  nextValue: T,
): ResponsiveObject<T> {
  const obj = normalizeResponsive(current);
  if (obj.linked) {
    return {
      linked: true,
      values: {
        mobile: nextValue,
        tablet: nextValue,
        desktop: nextValue,
        ultrawide: nextValue,
      },
    };
  }
  return {
    linked: false,
    values: {
      ...obj.values,
      [breakpoint]: nextValue,
    },
  };
}

export function toggleResponsiveLink<T>(
  current: ResponsiveValue<T>,
  activeBreakpoint: Breakpoint,
): ResponsiveObject<T> {
  const obj = normalizeResponsive(current);
  const seed = obj.values[activeBreakpoint];
  if (obj.linked) {
    // Unlink while preserving the active value as starting point on all 4 breakpoints
    return {
      linked: false,
      values: {
        mobile: obj.values.mobile ?? seed,
        tablet: obj.values.tablet ?? seed,
        desktop: obj.values.desktop ?? seed,
        ultrawide: obj.values.ultrawide ?? seed,
      },
    };
  }
  // Re-link and unify all 4 breakpoints to the currently viewed value
  return {
    linked: true,
    values: {
      mobile: seed,
      tablet: seed,
      desktop: seed,
      ultrawide: seed,
    },
  };
}
