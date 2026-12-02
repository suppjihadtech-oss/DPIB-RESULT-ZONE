import React, { useState, useEffect, useMemo } from 'react';
import { Check, CheckCircle2, Search, X } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { SelectOption } from './SelectBottomSheet';
import { toBanglaDigits } from '../../utils/bangla';

export interface MultiSelectBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: SelectOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  allOptionValue?: string;
  maxSelections?: number;
  minSelections?: number;
  itemLabel?: string;
  searchable?: boolean;
  allowEmpty?: boolean;
  zIndex?: string;
}

export const MultiSelectBottomSheet: React.FC<MultiSelectBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  options,
  selectedValues,
  onChange,
  allOptionValue,
  maxSelections,
  minSelections = 0,
  itemLabel = 'আইটেম',
  searchable,
  allowEmpty = false,
  zIndex = 'z-[10002]',
}) => {
  const [tempSelected, setTempSelected] = useState<string[]>(selectedValues);
  const [searchTerm, setSearchTerm] = useState('');
  const [warningMessage, setWarningMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTempSelected(selectedValues);
      setSearchTerm('');
      setWarningMessage('');
    }
  }, [isOpen, selectedValues]);

  const isSearchable = searchable ?? options.length > 9;

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = searchTerm.toLowerCase();
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(term) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(term)) ||
        (opt.badge && opt.badge.toLowerCase().includes(term)) ||
        opt.value.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  const toggleValue = (val: string) => {
    setWarningMessage('');

    if (allOptionValue && val === allOptionValue) {
      if (tempSelected.includes(allOptionValue)) {
        if (!allowEmpty && minSelections > 0) {
          setWarningMessage(`কমপক্ষে ${toBanglaDigits(minSelections)}টি ${itemLabel} নির্বাচন করুন।`);
          return;
        }
        setTempSelected([]);
      } else {
        setTempSelected([allOptionValue]);
      }
      return;
    }

    const withoutAll = allOptionValue
      ? tempSelected.filter((v) => v !== allOptionValue)
      : tempSelected;

    if (withoutAll.includes(val)) {
      const next = withoutAll.filter((v) => v !== val);
      setTempSelected(next);
    } else {
      if (maxSelections && withoutAll.length >= maxSelections) {
        setWarningMessage(`একসাথে সর্বোচ্চ ${toBanglaDigits(maxSelections)}টি ${itemLabel} নির্বাচন করা যাবে।`);
        return;
      }
      setTempSelected([...withoutAll, val]);
    }
  };

  const handleApply = () => {
    if (!allowEmpty && tempSelected.length === 0) {
      setWarningMessage(`অনুগ্রহ করে কমপক্ষে একটি ${itemLabel} নির্বাচন করুন।`);
      return;
    }
    if (minSelections > 0 && tempSelected.length < minSelections && !(allOptionValue && tempSelected.includes(allOptionValue))) {
      setWarningMessage(`কমপক্ষে ${toBanglaDigits(minSelections)}টি ${itemLabel} নির্বাচন করুন।`);
      return;
    }
    onChange(tempSelected);
    onClose();
  };

  const handleClearAll = () => {
    setTempSelected([]);
    setWarningMessage('');
  };

  const isAllSelected = Boolean(allOptionValue && tempSelected.includes(allOptionValue));
  const specificCount = allOptionValue
    ? tempSelected.filter((v) => v !== allOptionValue).length
    : tempSelected.length;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxHeight="max-h-[85vh]"
      zIndex={zIndex}
    >
      <div className="space-y-3.5 font-bengali pb-3">
        {/* Top Info & Counter Bar */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-700">নির্বাচিত:</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-black font-mono ${
                maxSelections && specificCount >= maxSelections
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : tempSelected.length > 0
                  ? 'bg-violet-100 text-violet-800 border border-violet-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isAllSelected
                ? 'সকল'
                : maxSelections
                ? `${toBanglaDigits(specificCount)}/${toBanglaDigits(maxSelections)}টি`
                : `${toBanglaDigits(specificCount)}টি`}
            </span>
            {maxSelections && specificCount >= maxSelections && !isAllSelected && (
              <span className="text-[11px] font-bold text-amber-700">(সর্বোচ্চ সীমা পূর্ণ)</span>
            )}
          </div>

          {tempSelected.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
            >
              সব মুছুন
            </button>
          )}
        </div>

        {/* Search bar if needed */}
        {isSearchable && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9.5 pr-4 py-2 bg-slate-50 border border-slate-200/90 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:border-violet-500 outline-none transition-all placeholder:text-slate-400"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Warning Notification */}
        {warningMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center gap-2">
            <X className="w-4 h-4 shrink-0" />
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Options List */}
        <div className="space-y-2 max-h-[46vh] overflow-y-auto px-0.5">
          {filteredOptions.map((opt) => {
            const isSelected = tempSelected.includes(opt.value);
            const isOptionAll = Boolean(allOptionValue && opt.value === allOptionValue);
            const isDisabled =
              !isSelected &&
              ((!isOptionAll && isAllSelected) ||
                (!isOptionAll && Boolean(maxSelections) && specificCount >= (maxSelections || 0)));
            const Icon = opt.icon;

            return (
              <div
                key={opt.value}
                onClick={() => {
                  if (!isDisabled) toggleValue(opt.value);
                }}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-violet-50/90 border-violet-500 shadow-2xs ring-1 ring-violet-500 cursor-pointer'
                    : isDisabled
                    ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                    : 'bg-white hover:bg-slate-50 border-slate-200/90 hover:border-violet-300 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {Icon && (
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-violet-700 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-xs sm:text-sm font-bold truncate ${
                        isSelected ? 'text-violet-950 font-black' : 'text-slate-800'
                      }`}
                    >
                      {opt.label}
                    </p>
                    {opt.sublabel && (
                      <span className="text-[10px] font-semibold text-slate-400 block truncate">
                        {opt.sublabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {opt.badge && (
                    <span
                      className={`px-2 py-0.5 text-[10px] font-black rounded-lg font-mono ${
                        isSelected ? 'bg-violet-200 text-violet-900' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  )}
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all ${
                      isSelected
                        ? 'bg-violet-700 border-violet-700 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Chips Preview */}
        {tempSelected.length > 0 && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] font-bold text-slate-500 mr-1">নির্বাচিত:</span>
            {tempSelected.map((val) => {
              const opt = options.find((o) => o.value === val);
              return (
                <span
                  key={val}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-violet-100 text-violet-800 border border-violet-200 rounded-xl text-xs font-bold"
                >
                  <span>{opt?.label || val}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleValue(val);
                    }}
                    className="hover:text-rose-600 cursor-pointer p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {/* Confirm Action Button */}
        <div className="pt-1">
          <button
            type="button"
            onClick={handleApply}
            className="w-full py-3 bg-violet-700 hover:bg-violet-800 text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isAllSelected
                ? 'সকল নির্বাচন নিশ্চিত করুন'
                : tempSelected.length > 0
                ? `${toBanglaDigits(tempSelected.length)}টি ${itemLabel} নিশ্চিত করুন`
                : 'বন্ধ করুন'}
            </span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
