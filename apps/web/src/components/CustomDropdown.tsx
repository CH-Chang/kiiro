import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
}

interface CustomDropdownProps {
  label?: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  label,
  options,
  value,
  onChange,
  placeholder = '請選擇',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-kinari-border dark:border-charcoal-border bg-white dark:bg-charcoal-card text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-acid focus:border-transparent active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 truncate">
          {selectedOption?.icon && <span className="text-neutral-500">{selectedOption.icon}</span>}
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {selectedOption ? selectedOption.label : placeholder}
            </div>
            {selectedOption?.sublabel && (
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {selectedOption.sublabel}
              </div>
            )}
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-neutral-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 left-0 right-0 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-kinari-border dark:border-charcoal-border bg-white/95 dark:bg-charcoal-card/95 backdrop-blur-md shadow-xl py-1.5"
          >
            {options.length === 0 ? (
              <div className="px-3.5 py-3 text-xs text-neutral-400 text-center">暫無選項</div>
            ) : (
              options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-left transition-colors duration-100 ${
                      isSelected
                        ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/50 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {option.icon && (
                        <span className={isSelected ? 'text-neutral-900 dark:text-acid' : 'text-neutral-400'}>
                          {option.icon}
                        </span>
                      )}
                      <div>
                        <div className="text-sm truncate">{option.label}</div>
                        {option.sublabel && (
                          <div className="text-[11px] text-neutral-400 truncate">
                            {option.sublabel}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-acid shadow-[0_0_8px_#EAFF00]" />
                    )}
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
