import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, Sparkles, X } from 'lucide-react';
import { Ingredient } from '../types';

export function getBottleAccent(ing?: Ingredient): { bg: string; border: string; dot: string; text: string } {
  if (!ing) {
    return { bg: 'bg-[#1D1813]', border: 'border-[#332B23]', dot: '#8E806F', text: 'text-[#9A8B7A]' };
  }
  const sub = ing.subCategory.toLowerCase();
  if (sub.includes('calvados') || sub.includes('apple') || sub.includes('eau-de-vie')) {
    return { bg: 'bg-[#2A2013]', border: 'border-[#D4A253]/45', dot: '#E2AC4E', text: 'text-[#F1D296]' };
  }
  if (sub.includes('cognac') || sub.includes('jerez') || sub.includes('bourbon') || sub.includes('rye')) {
    return { bg: 'bg-[#281C13]', border: 'border-[#C87D42]/45', dot: '#D98643', text: 'text-[#F0BA8A]' };
  }
  if (sub.includes('gin')) {
    return { bg: 'bg-[#16231C]', border: 'border-[#6EA887]/45', dot: '#7AB893', text: 'text-[#B2DFC4]' };
  }
  if (sub.includes('rum')) {
    return { bg: 'bg-[#162226]', border: 'border-[#6EA8B8]/45', dot: '#78B7C9', text: 'text-[#B4DCE8]' };
  }
  if (sub.includes('vermouth') || sub.includes('aperitivo') || sub.includes('aperitif')) {
    return { bg: 'bg-[#2A1617]', border: 'border-[#C25450]/45', dot: '#D45D58', text: 'text-[#F2ACA9]' };
  }
  if (sub.includes('coffee')) {
    return { bg: 'bg-[#221915]', border: 'border-[#9C6E4E]/45', dot: '#B3805B', text: 'text-[#DFBDA4]' };
  }
  if (sub.includes('floral') || sub.includes('cherry')) {
    return { bg: 'bg-[#211A2B]', border: 'border-[#9E87D4]/45', dot: '#B29CE6', text: 'text-[#D6C9F7]' };
  }
  if (sub.includes('orange') || sub.includes('citrus')) {
    return { bg: 'bg-[#2B2012]', border: 'border-[#E69E3E]/45', dot: '#F0AA4B', text: 'text-[#F9D29B]' };
  }
  if (sub.includes('herbal') || sub.includes('absinthe')) {
    return { bg: 'bg-[#1C2415]', border: 'border-[#93B368]/45', dot: '#A4C776', text: 'text-[#CFE6B0]' };
  }
  return { bg: 'bg-[#1F1C19]', border: 'border-[#7A7065]/40', dot: '#BFB5A8', text: 'text-[#E3DCD3]' };
}

interface BottlePickerDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  options: Ingredient[];
  selectedId: string;
  allowNone?: boolean;
  barSet: Set<string>;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export const BottlePickerDialog: React.FC<BottlePickerDialogProps> = ({
  open,
  title,
  subtitle,
  options,
  selectedId,
  allowNone = false,
  barSet,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [subFilter, setSubFilter] = useState<string>('All');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSubFilter('All');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const subCategories = useMemo(() => {
    const set = new Set<string>();
    options.forEach((o) => set.add(o.subCategory));
    return ['All', ...Array.from(set)];
  }, [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return options.filter((o) => {
      if (subFilter !== 'All' && o.subCategory !== subFilter) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.subCategory.toLowerCase().includes(q) ||
        o.notes.toLowerCase().includes(q) ||
        o.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [options, query, subFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-[28px] bg-[#171310] border border-[#3A3127] shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden"
      >
        {/* M3 Dialog Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#2A231C] flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono-spec uppercase tracking-[0.24em] text-[#D4A253]">
              Atelier Bottle Vault
            </p>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#F7F0E4] leading-tight mt-0.5">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-[#9E8F7D] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#241E18] hover:bg-[#332A21] text-[#C7B9A7] transition cursor-pointer"
            aria-label="Close bottle picker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* M3 Search Bar & Horizontal Filter Chips */}
        <div className="px-6 py-3.5 bg-[#13100D] border-b border-[#262019] space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9A8B7A] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bottle, style, or flavor note (e.g. apple, 100-proof, sherry, pine)..."
              className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#1E1914] border border-[#352C23] text-sm text-[#F4ECE0] placeholder:text-[#7F7263] focus:outline-none focus:border-[#D4A253] transition"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {subCategories.map((cat) => {
              const active = subFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSubFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition cursor-pointer ${
                    active
                      ? 'bg-[#D4A253] text-[#120F0B] border-[#D4A253] font-semibold'
                      : 'bg-[#1B1713] text-[#B9AA96] border-[#2E261E] hover:border-[#4A3E32] hover:text-[#F4ECE0]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* M3 Selectable Bottle Grid */}
        <div className="p-5 overflow-y-auto flex-1">
          {allowNone && (
            <button
              type="button"
              onClick={() => {
                onSelect('');
                onClose();
              }}
              className={`w-full mb-3 px-4 py-2.5 rounded-2xl border text-left text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                selectedId === ''
                  ? 'bg-[#262019] border-[#D4A253] text-[#F4D9A0]'
                  : 'bg-[#120F0C] border-[#28211A] text-[#9A8B7A] hover:border-[#43372C] hover:text-[#E6D9C7]'
              }`}
            >
              <span>None (Leave this slot empty)</span>
              {selectedId === '' && <Check className="w-4 h-4 text-[#D4A253]" />}
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((ing) => {
              const isSelected = ing.id === selectedId;
              const isWishlist = !barSet.has(ing.id);
              const accent = getBottleAccent(ing);

              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => {
                    onSelect(ing.id);
                    onClose();
                  }}
                  className={`group text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                    isSelected
                      ? 'bg-[#231D16] border-[#D4A253] shadow-lg shadow-[#D4A253]/12'
                      : 'bg-[#13100D] border-[#28211A] hover:bg-[#1A1511] hover:border-[#493D30]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 ring-4 ring-white/5"
                          style={{ backgroundColor: accent.dot }}
                        />
                        <span className="text-[10.5px] font-mono-spec uppercase tracking-wider text-[#A89A88] truncate">
                          {ing.subCategory}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isWishlist && (
                          <span className="text-[9.5px] font-mono-spec uppercase px-1.5 py-0.5 rounded-full bg-[#E07A5F]/15 text-[#E07A5F] border border-[#E07A5F]/30">
                            Wishlist
                          </span>
                        )}
                        {ing.abv > 0 && (
                          <span className="font-mono-spec text-[10.5px] px-2 py-0.5 rounded-full bg-[#1E1914] text-[#DFBA76] border border-[#312820]">
                            {ing.abv}%
                          </span>
                        )}
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[#D4A253] text-[#120F0B] flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="font-serif-display text-xl font-semibold text-[#F6EFE4] leading-snug mt-1.5 group-hover:text-[#F4D9A0] transition">
                      {ing.name}
                    </div>
                    <p className="text-[11.5px] text-[#9E8F7D] mt-1 line-clamp-2 leading-relaxed">
                      {ing.notes}
                    </p>
                  </div>

                  {/* Mini M3 Flavor Profile Bars */}
                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#221C16]">
                    {[
                      { label: 'Sweet', val: ing.flavor.sweetness, color: '#E6B84C' },
                      { label: 'Spice', val: ing.flavor.bitterSpice, color: '#C57B57' },
                      { label: 'Botanical', val: ing.flavor.fruitBotanical, color: '#7E9A68' },
                    ].map((bar) => (
                      <div key={bar.label}>
                        <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-[#7F7263] mb-1">
                          <span>{bar.label}</span>
                        </div>
                        <div className="h-1 rounded-full bg-[#241E18] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, bar.val * 10)}%`,
                              backgroundColor: bar.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="py-10 text-center text-xs text-[#8E806F]">
              <Sparkles className="w-5 h-5 text-[#D4A253] mx-auto mb-2 opacity-70" />
              No bottles match “{query}”. Try clearing your search or toggling Peek Wishlist.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
