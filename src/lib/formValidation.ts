export type RoastFieldName =
  | 'guestAlias'
  | 'email'
  | 'phone'
  | 'startingChips'
  | 'visitDate';

export type RoastRuleId =
  | 'empty'
  | 'too_short'
  | 'too_long'
  | 'invalid_email'
  | 'invalid_phone'
  | 'number_range'
  | 'past_date';

export interface VipReservationValues {
  guestAlias: string;
  email: string;
  phone: string;
  startingChips: string;
  visitDate: string;
}

export interface FieldValidationError {
  field: RoastFieldName;
  label: string;
  rule: RoastRuleId;
  roast: string;
  correction: string;
}

export const VIP_FIELD_ORDER: RoastFieldName[] = [
  'guestAlias',
  'email',
  'phone',
  'startingChips',
  'visitDate',
];

export function getTodayIsoLocal(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateGuestAlias(raw: string): FieldValidationError | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      field: 'guestAlias',
      label: 'Guest Alias',
      rule: 'empty',
      roast: 'You left this emptier than my social calendar. Fill it in!',
      correction: 'Enter a guest alias between 3 and 28 characters.',
    };
  }
  if (trimmed.length < 3) {
    return {
      field: 'guestAlias',
      label: 'Guest Alias',
      rule: 'too_short',
      roast: "That's a little too brief. Give me some more information!",
      correction: 'Use at least 3 characters so the dealers know who is seated.',
    };
  }
  if (trimmed.length > 28) {
    return {
      field: 'guestAlias',
      label: 'Guest Alias',
      rule: 'too_long',
      roast: 'Whoa, that alias reads like an epic trilogy rather than a table badge.',
      correction: 'Keep your guest alias at 28 characters or fewer.',
    };
  }
  return null;
}

export function validateEmailAddress(raw: string): FieldValidationError | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      field: 'email',
      label: 'Email Address',
      rule: 'empty',
      roast: 'An empty inbox box? Even owl post needs somewhere to land.',
      correction: 'Enter an email address like name@example.com.',
    };
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(trimmed)) {
    return {
      field: 'email',
      label: 'Email Address',
      rule: 'invalid_email',
      roast: "That's not an email, that's a cry for help.",
      correction: 'Try a valid format such as name@example.com.',
    };
  }
  return null;
}

export function validatePhoneNumber(raw: string): FieldValidationError | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      field: 'phone',
      label: 'VIP Phone Number',
      rule: 'empty',
      roast: 'Zero digits on the VIP line? That line stays very quiet.',
      correction: 'Enter a 10 to 15 digit phone number.',
    };
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      field: 'phone',
      label: 'VIP Phone Number',
      rule: 'invalid_phone',
      roast: "Letters in a phone field? That's creative, not callable.",
      correction: 'Use digits only (10–15 digits, spaces, dashes, or + allowed).',
    };
  }
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return {
      field: 'phone',
      label: 'VIP Phone Number',
      rule: 'invalid_phone',
      roast: "Those numbers aren't making sense. Check your phone number!",
      correction: 'Enter between 10 and 15 numeric digits (e.g., +1 555-019-2834).',
    };
  }
  return null;
}

export function validateStartingChips(raw: string): FieldValidationError | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return {
      field: 'startingChips',
      label: 'Opening Stake',
      rule: 'empty',
      roast: 'Trying to bluff an empty chip stack? Bold, yet mathematically zero.',
      correction: 'Enter a whole chip amount between 50 and 10,000.',
    };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 50 || parsed > 10000) {
    return {
      field: 'startingChips',
      label: 'Opening Stake',
      rule: 'number_range',
      roast: "That's ambitious. But please enter a valid number.",
      correction: 'Choose a whole number between 50 and 10,000 chips.',
    };
  }
  return null;
}

export function validateVisitDate(raw: string, todayIso = getTodayIsoLocal()): FieldValidationError | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      field: 'visitDate',
      label: 'Reservation Date',
      rule: 'empty',
      roast: 'Leaving the calendar blank makes booking a table a pure guessing game.',
      correction: 'Pick today or any upcoming future date.',
    };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      field: 'visitDate',
      label: 'Reservation Date',
      rule: 'past_date',
      roast: 'That date string looks scrambled beyond recognition.',
      correction: 'Select a valid calendar date in YYYY-MM-DD format.',
    };
  }
  if (trimmed < todayIso) {
    return {
      field: 'visitDate',
      label: 'Reservation Date',
      rule: 'past_date',
      roast: 'Time traveller? That date is already gone!',
      correction: `Choose today (${todayIso}) or a future date.`,
    };
  }
  return null;
}

export function validateSingleField(
  field: RoastFieldName,
  value: string,
  todayIso = getTodayIsoLocal(),
): FieldValidationError | null {
  switch (field) {
    case 'guestAlias':
      return validateGuestAlias(value);
    case 'email':
      return validateEmailAddress(value);
    case 'phone':
      return validatePhoneNumber(value);
    case 'startingChips':
      return validateStartingChips(value);
    case 'visitDate':
      return validateVisitDate(value, todayIso);
  }
}

export function validateVipReservationForm(
  values: VipReservationValues,
  todayIso = getTodayIsoLocal(),
): {
  valid: boolean;
  errors: Partial<Record<RoastFieldName, FieldValidationError>>;
  orderedErrors: FieldValidationError[];
} {
  const errors: Partial<Record<RoastFieldName, FieldValidationError>> = {};
  const orderedErrors: FieldValidationError[] = [];

  for (const field of VIP_FIELD_ORDER) {
    const err = validateSingleField(field, values[field] ?? '', todayIso);
    if (err) {
      errors[field] = err;
      orderedErrors.push(err);
    }
  }

  return {
    valid: orderedErrors.length === 0,
    errors,
    orderedErrors,
  };
}
