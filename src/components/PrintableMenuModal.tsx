import React from 'react';
import { Printer, X } from 'lucide-react';
import { TEMPLATE_MAP } from '../data/codex';
import { Ingredient, SavedCreation } from '../types';

interface PrintableMenuModalProps {
  open: boolean;
  onClose: () => void;
  residenceName: string;
  creations: SavedCreation[];
  ingredientsMap: Record<string, Ingredient>;
}

export const PrintableMenuModal: React.FC<PrintableMenuModalProps> = ({
  open,
  onClose,
  residenceName,
  creations,
  ingredientsMap,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md print:static print:bg-white print:p-0">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-[#3B3126] print:max-h-none print:border-none print:shadow-none">
        {/* Modal Chrome (hidden when printing) */}
        <div className="px-5 py-3.5 bg-[#15120F] border-b border-[#2B241D] flex items-center justify-between print:hidden">
          <span className="text-xs uppercase tracking-[0.2em] text-[#D4A253] font-medium">
            Printable Tasting Menu Preview
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#211C17] hover:bg-[#2F2820] text-[#B9AA96] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Luxury Ivory Parchment Menu Card */}
        <div className="printable-menu overflow-y-auto bg-[#F7F1E6] text-[#1D1813] p-8 sm:p-12">
          <div className="border-2 border-[#C8B48F] p-6 sm:p-8">
            <div className="border border-[#C8B48F]/60 p-6 sm:p-8 text-center">
              <p className="text-[10px] font-mono-spec uppercase tracking-[0.35em] text-[#8B6A32]">
                Private Cocktail Program
              </p>
              <h2 className="font-serif-display text-4xl sm:text-5xl font-semibold tracking-wide text-[#1A1510] mt-2">
                {residenceName}
              </h2>
              <div className="w-16 h-px bg-[#B58C45] mx-auto my-4" />
              <p className="text-xs italic text-[#6B5D4D]">
                Crafted in the Six Root Templates of the Cocktail Codex
              </p>

              <div className="mt-8 space-y-6 text-left">
                {creations.map((c) => {
                  const tpl = TEMPLATE_MAP[c.lab.templateId];
                  const parts = [
                    ingredientsMap[c.lab.coreSpiritId]?.shortName,
                    c.lab.useSplitBase ? ingredientsMap[c.lab.splitSpiritId]?.shortName : null,
                    c.lab.modifierId ? ingredientsMap[c.lab.modifierId]?.shortName : null,
                    c.lab.secondModifierId ? ingredientsMap[c.lab.secondModifierId]?.shortName : null,
                    c.lab.citrusId ? ingredientsMap[c.lab.citrusId]?.shortName : null,
                    c.lab.sweetenerId ? ingredientsMap[c.lab.sweetenerId]?.shortName : null,
                    c.lab.topperId ? ingredientsMap[c.lab.topperId]?.shortName : null,
                    c.lab.accentId ? ingredientsMap[c.lab.accentId]?.shortName : null,
                  ].filter(Boolean);

                  return (
                    <div key={c.id} className="border-b border-[#D8C9AE]/70 pb-5 last:border-b-0 last:pb-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-serif-display text-2xl font-semibold text-[#1A1510]">
                          {c.name}
                        </h3>
                        <span className="font-mono-spec text-[10px] uppercase tracking-widest text-[#8B6A32] shrink-0">
                          {tpl.codexNumber} · {tpl.name}
                        </span>
                      </div>
                      <p className="text-xs text-[#4C4135] mt-1 tracking-wide">
                        {parts.join(' · ')}
                      </p>
                      {c.tastingNotes && (
                        <p className="text-xs italic text-[#786958] mt-1.5 leading-relaxed">
                          {c.tastingNotes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 pt-4 border-t border-[#C8B48F]/60 text-[10px] font-mono-spec uppercase tracking-[0.25em] text-[#8B6A32]">
                CODEX // ATELIER · SERVED TO ORDER
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
