import React, { useState } from 'react';
import { ArrowUpRight, BookOpen, Download, Home, Printer, Star, Trash2 } from 'lucide-react';
import { CODEX_RECIPES, getLabArtwork, TEMPLATE_MAP } from '../data/codex';
import { Ingredient, SavedCreation } from '../types';
import { PrintableMenuModal } from './PrintableMenuModal';

interface HouseMenuProps {
  activeBarName: string;
  creations: SavedCreation[];
  ingredientsMap: Record<string, Ingredient>;
  onLoadCreation: (creation: SavedCreation) => void;
  onDeleteCreation: (id: string) => void;
  onRateCreation: (id: string, rating: number) => void;
}

export const HouseMenu: React.FC<HouseMenuProps> = ({
  activeBarName,
  creations,
  ingredientsMap,
  onLoadCreation,
  onDeleteCreation,
  onRateCreation,
}) => {
  const [printOpen, setPrintOpen] = useState(false);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(creations, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'codex-atelier-house-menu.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (creations.length === 0) {
    return (
      <div className="rounded-2xl bg-[#14110E] border border-[#2B241D] p-12 text-center max-w-xl mx-auto my-8">
        <BookOpen className="w-10 h-10 text-[#D4A253] mx-auto mb-3 opacity-80" />
        <h3 className="font-serif-display text-2xl text-[#F5EDE2] font-semibold">
          Your House Menu Is Ready for Its First Entry
        </h3>
        <p className="text-xs text-[#9E8F7D] mt-2 leading-relaxed">
          Design an original in the <strong className="text-[#E6D9C7]">Ideation Lab</strong> or spin a riff from the{' '}
          <strong className="text-[#E6D9C7]">Codex Library</strong>, then click{' '}
          <em>Save to Menu</em> to archive your signature specs with tasting notes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#D4A253] font-medium">
            Private Tasting Notebook
          </p>
          <h2 className="font-serif-display text-3xl text-[#F5EDE2] font-semibold">
            House Menu & Saved Riffs ({creations.length})
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPrintOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Printable Dinner Menu
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1A1612] hover:bg-[#25201A] border border-[#352C23] text-xs text-[#DFBA76] font-medium transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {creations.map((c) => {
          const tpl = TEMPLATE_MAP[c.lab.templateId];
          const matchedRecipe = CODEX_RECIPES.find((r) => r.name.toLowerCase() === c.name.toLowerCase());
          const core = ingredientsMap[c.lab.coreSpiritId]?.shortName ?? c.lab.coreSpiritId;
          const split = c.lab.useSplitBase ? ingredientsMap[c.lab.splitSpiritId]?.shortName : null;
          const mod = c.lab.modifierId ? ingredientsMap[c.lab.modifierId]?.shortName : null;
          const citrus = c.lab.citrusId ? ingredientsMap[c.lab.citrusId]?.shortName : null;
          const topper = c.lab.topperId ? ingredientsMap[c.lab.topperId]?.shortName : null;

          return (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-2xl bg-[#14110E] border border-[#2C251E] hover:border-[#D4A253]/50 overflow-hidden transition"
            >
              <div>
                <div className="relative h-44 w-full overflow-hidden border-b border-[#241E18]">
                  <img
                    src={matchedRecipe?.imageUrl || getLabArtwork(c.lab, matchedRecipe?.id)}
                    alt={c.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14110E] via-transparent to-transparent opacity-75" />
                </div>

                <div className="p-5 pb-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className="text-[10px] font-mono-spec uppercase tracking-wider px-2 py-0.5 rounded-md border"
                      style={{
                        color: tpl.accentColor,
                        borderColor: `${tpl.accentColor}44`,
                        backgroundColor: `${tpl.accentColor}12`,
                      }}
                    >
                      {tpl.codexNumber} · {tpl.name}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#9A8B7A]">
                      <Home className="w-3 h-3 text-[#D4A253]" />
                      {c.barName}
                    </span>
                  </div>

                  <h3 className="font-serif-display text-2xl font-semibold text-[#F6EFE4]">
                    {c.name}
                  </h3>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mt-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => onRateCreation(c.id, star)}
                        className="cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            star <= c.rating
                              ? 'fill-[#D4A253] text-[#D4A253]'
                              : 'text-[#4B4035]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-[10px] text-[#7D6F60] font-mono-spec">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Summary pills */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {[core, split, mod, citrus, topper].filter(Boolean).map((item, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-[#1D1813] border border-[#302820] text-[11px] text-[#DDD1C1]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  {c.tastingNotes && (
                    <p className="mt-3 text-xs text-[#A89A88] leading-relaxed italic">
                      “{c.tastingNotes}”
                    </p>
                  )}
                </div>
              </div>

              <div className="p-5 pt-3 mt-4 border-t border-[#241E18] flex items-center justify-between">
                <button
                  onClick={() => onDeleteCreation(c.id)}
                  className="p-1.5 text-[#7D6F60] hover:text-[#E07A5F] transition cursor-pointer"
                  title="Delete saved drink"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onLoadCreation(c)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1A15] hover:bg-[#D4A253] text-[#EBD7B4] hover:text-[#120F0B] text-xs font-medium transition cursor-pointer"
                >
                  Open in Lab
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <PrintableMenuModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        residenceName={activeBarName}
        creations={creations}
        ingredientsMap={ingredientsMap}
      />
    </div>
  );
};
