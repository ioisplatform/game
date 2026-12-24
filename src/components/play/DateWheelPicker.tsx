import React from 'react';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WHEEL_YEARS = Array.from({ length: 56 }, (_, i) => 1965 + i);

interface DateWheelPickerProps {
  day: number;
  month: number; // 1..12
  year: number;
  onChangeDay: (day: number) => void;
  onChangeMonth: (month: number) => void;
  onChangeYear: (year: number) => void;
}

function wrapVal(val: number, min: number, max: number): number {
  const span = max - min + 1;
  return ((((val - min) % span) + span) % span) + min;
}

/**
 * Clean 3-column Day | Month | Year wheel matching the uploaded Date picker
 * and Birthday onboarding screenshots. Supports tap on neighbor rows and mouse wheel.
 */
export const DateWheelPicker: React.FC<DateWheelPickerProps> = ({
  day,
  month,
  year,
  onChangeDay,
  onChangeMonth,
  onChangeYear,
}) => {
  const maxDay = new Date(year, month, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  const minYear = WHEEL_YEARS[0];
  const maxYear = WHEEL_YEARS[WHEEL_YEARS.length - 1];

  const handleWheel = (e: React.WheelEvent, stepFn: (dir: 1 | -1) => void) => {
    e.preventDefault();
    stepFn(e.deltaY > 0 ? 1 : -1);
  };

  const renderColumn = (
    items: Array<{ label: string; value: number; offset: number }>,
    onSelect: (val: number) => void,
    stepFn: (dir: 1 | -1) => void
  ) => (
    <div
      className="relative z-10 flex flex-col items-center justify-center select-none touch-pan-y cursor-ns-resize"
      onWheel={(e) => handleWheel(e, stepFn)}
    >
      {items.map((item) => {
        const abs = Math.abs(item.offset);
        const cls =
          abs === 0
            ? 'h-10 text-[16px] font-medium text-slate-900'
            : abs === 1
            ? 'h-9 text-[14px] font-normal text-slate-400 hover:text-slate-600'
            : abs === 2
            ? 'h-8 text-[12.5px] font-normal text-slate-300 hover:text-slate-500'
            : 'h-6 text-[11px] font-normal text-slate-200/80 hover:text-slate-400';
        return (
          <button
            key={`${item.offset}-${item.value}`}
            type="button"
            onClick={() => onSelect(item.value)}
            className={`w-full flex items-center justify-center tabular-nums transition-colors cursor-pointer ${cls}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );

  const dayItems = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const val = wrapVal(safeDay + offset, 1, maxDay);
    return { label: String(val), value: val, offset };
  });

  const monthItems = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const val = wrapVal(month + offset, 1, 12);
    return { label: MONTHS[val - 1], value: val, offset };
  });

  const yearItems = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const val = wrapVal(year + offset, minYear, maxYear);
    return { label: String(val), value: val, offset };
  });

  return (
    <div className="relative grid grid-cols-3 w-full py-1 overflow-hidden">
      {/* Subtle top/bottom fade masks matching screenshots */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white via-white/80 to-transparent z-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/80 to-transparent z-20"
      />
      {/* Hairline center band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 border-y border-slate-200/90 bg-white z-0"
      />

      {renderColumn(dayItems, onChangeDay, (dir) => onChangeDay(wrapVal(safeDay + dir, 1, maxDay)))}
      {renderColumn(monthItems, onChangeMonth, (dir) => onChangeMonth(wrapVal(month + dir, 1, 12)))}
      {renderColumn(yearItems, onChangeYear, (dir) => onChangeYear(wrapVal(year + dir, minYear, maxYear)))}
    </div>
  );
};
