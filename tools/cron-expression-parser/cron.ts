// Numeric five-field cron semantics, including Cronie's day-field combination.
// https://man.openbsd.org/crontab.5
// https://github.com/cronie-crond/cronie/blob/master/src/cron.c

const MAX_MINUTE = 59;
const MAX_HOUR = 23;
const MAX_MONTH_DAY = 31;
const DAYS_PER_WEEK = 7;
const MINUTE_MS = 60_000;
export const PREVIEW_DAYS = 366;
const PREVIEW_MINUTES = PREVIEW_DAYS * 24 * 60;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface FieldSpec {
  name: string;
  label: string;
  min: number;
  max: number;
  names?: readonly string[];
  weekday?: boolean;
}

const FIELD_SPECS: readonly FieldSpec[] = [
  { name: 'minute', label: 'Minute', min: 0, max: MAX_MINUTE },
  { name: 'hour', label: 'Hour', min: 0, max: MAX_HOUR },
  { name: 'day of month', label: 'Day (month)', min: 1, max: MAX_MONTH_DAY },
  { name: 'month', label: 'Month', min: 1, max: 12, names: MONTH_NAMES },
  { name: 'day of week', label: 'Day (week)', min: 0, max: DAYS_PER_WEEK, names: WEEKDAY_NAMES, weekday: true },
];

export interface CronField {
  expression: string;
  spec: FieldSpec;
  values: ReadonlySet<number>;
  startsWithWildcard: boolean;
}

export type CronFields = [CronField, CronField, CronField, CronField, CronField];
export type ParsedCron =
  | { valid: true; error: ''; expression: string; fields: CronFields }
  | { valid: false; error: string };

function parseSegment(segment: string, spec: FieldSpec): number[] {
  const match = segment.match(/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/);
  if (!match) {
    throw new Error(`${spec.name}: "${segment}" is not a number, range, or wildcard step`);
  }
  const [, base, stepText] = match;
  const step = stepText === undefined ? 1 : Number(stepText);
  if (!Number.isSafeInteger(step) || step < 1) {
    throw new Error(`${spec.name}: step must be a positive whole number`);
  }
  const isRange = base.includes('-');
  if (stepText !== undefined && base !== '*' && !isRange) {
    throw new Error(`${spec.name}: use a range or * before a step`);
  }
  const bounds = base === '*' ? [spec.min, spec.max] : base.split('-').map(Number);
  const start = bounds[0];
  const end = bounds.length === 1 ? start : bounds[1];
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)
    || start < spec.min || end > spec.max || start > end) {
    throw new Error(`${spec.name}: range must ascend within ${spec.min}-${spec.max}`);
  }
  const values: number[] = [];
  for (let value = start; value <= end; value += step) {
    values.push(spec.weekday ? value % DAYS_PER_WEEK : value);
  }
  return values;
}

function parseField(expression: string, spec: FieldSpec): CronField {
  const values = new Set(expression.split(',').flatMap(segment => parseSegment(segment, spec)));
  return { expression, spec, values, startsWithWildcard: expression.startsWith('*') };
}

export function parseCron(expression: string): ParsedCron {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== FIELD_SPECS.length) {
    return { valid: false, error: 'Must have exactly 5 fields (minute hour day month weekday)' };
  }
  try {
    const fields = FIELD_SPECS.map((spec, index) => parseField(parts[index], spec)) as CronFields;
    return { valid: true, error: '', expression: parts.join(' '), fields };
  } catch (error) {
    return { valid: false, error: error instanceof Error ? error.message : 'Invalid cron expression' };
  }
}

export function describeCronField(field: CronField): string {
  if (field.expression === '*') {
    return `every ${field.spec.name}`;
  }
  const labels = [...field.values].sort((first, second) => first - second).map(value => {
    const nameIndex = field.spec.weekday ? value : value - field.spec.min;
    return field.spec.names?.[nameIndex] ?? String(value);
  });
  return labels.join(', ');
}

export function humanizeCron(cron: Extract<ParsedCron, { valid: true }>): string {
  const [minute, hour, monthDay, month, weekDay] = cron.fields;
  const daily = monthDay.expression === '*' && month.expression === '*' && weekDay.expression === '*';
  if (daily && minute.expression === '*' && hour.expression === '*') {
    return 'Every minute';
  }
  if (daily && /^\d+$/.test(minute.expression) && /^\d+$/.test(hour.expression)) {
    return `Daily at ${hour.expression.padStart(2, '0')}:${minute.expression.padStart(2, '0')}`;
  }
  const dayJoin = monthDay.startsWithWildcard || weekDay.startsWithWildcard ? 'and' : 'or';
  return `Minute: ${describeCronField(minute)}; hour: ${describeCronField(hour)}; month: ${describeCronField(month)}; days: (${describeCronField(monthDay)}) ${dayJoin} (${describeCronField(weekDay)}).`;
}

export function matchesCron(fields: CronFields, date: Date): boolean {
  const [minute, hour, monthDay, month, weekDay] = fields;
  const dayOfMonthMatches = monthDay.values.has(date.getDate());
  const dayOfWeekMatches = weekDay.values.has(date.getDay());
  // Cronie records a day-field wildcard from its first character, including */n.
  const dayMatches = monthDay.startsWithWildcard || weekDay.startsWithWildcard
    ? dayOfMonthMatches && dayOfWeekMatches
    : dayOfMonthMatches || dayOfWeekMatches;
  return minute.values.has(date.getMinutes()) && hour.values.has(date.getHours())
    && month.values.has(date.getMonth() + 1) && dayMatches;
}

export function getNextRuns(fields: CronFields, now: Date, count = 6): Date[] {
  if (!Number.isFinite(now.getTime()) || !Number.isSafeInteger(count) || count < 1) {
    return [];
  }
  const runs: Date[] = [];
  const firstMinute = Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS + MINUTE_MS;
  for (let offset = 0; offset < PREVIEW_MINUTES && runs.length < count; offset++) {
    const candidate = new Date(firstMinute + offset * MINUTE_MS);
    if (matchesCron(fields, candidate)) {
      runs.push(candidate);
    }
  }
  return runs;
}
