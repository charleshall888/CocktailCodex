import React, { useEffect, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { TEMPLATE_MAP } from '../data/codex';
import { Ingredient, LabState } from '../types';
import { buildPrepPlan, formatAmount } from '../utils/codexEngine';

interface MakeModeModalProps {
  open: boolean;
  onClose: () => void;
  lab: LabState;
  servings: number;
  unit: 'oz' | 'ml';
  ingredientsMap: Record<string, Ingredient>;
}

export const MakeModeModal: React.FC<MakeModeModalProps> = ({
  open,
  onClose,
  lab,
  servings,
  unit,
  ingredientsMap,
}) => {
  const plan = buildPrepPlan(lab, ingredientsMap);
  const template = TEMPLATE_MAP[lab.templateId];

  const [secondsLeft, setSecondsLeft] = useState(plan.timerSeconds);
  const [running, setRunning] = useState(false);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);

  useEffect(() => {
    setSecondsLeft(plan.timerSeconds);
    setRunning(false);
    setDoneSteps([]);
  }, [open, plan.timerSeconds, lab.customName]);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running, secondsLeft]);

  if (!open) return null;

  const toggleStep = (idx: number) => {
    setDoneSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const lines: { name: string; amount: string }[] = [];
  const push = (id: string, oz: number) => {
    if (!id || oz <= 0) return;
    const ing = ingredientsMap[id];
    if (ing) lines.push({ name: ing.name, amount: formatAmount(oz, servings, unit) });
  };
  push(lab.coreSpiritId, lab.coreOz);
  if (lab.useSplitBase) push(lab.splitSpiritId, lab.splitOz);
  push(lab.modifierId, lab.modifierOz);
  push(lab.secondModifierId, lab.secondModifierOz);
  push(lab.citrusId, lab.citrusOz);
  push(lab.sweetenerId, lab.sweetenerOz);
  if (template.usesTexture) lines.push({ name: 'Whole Egg', amount: `${servings} whole` });
  push(lab.topperId, lab.topperOz);
  if (lab.accentId && lab.accentAmount) {
    lines.push({
      name: ingredientsMap[lab.accentId]?.name ?? lab.accentId,
      amount: servings > 1 ? `${lab.accentAmount} ×${servings}` : lab.accentAmount,
    });
  }
  if (lab.secondAccentId && lab.secondAccentAmount) {
    lines.push({
      name: ingredientsMap[lab.secondAccentId]?.name ?? lab.secondAccentId,
      amount: servings > 1 ? `${lab.secondAccentAmount} ×${servings}` : lab.secondAccentAmount,
    });
  }

  const pct = Math.max(0, Math.min(100, (secondsLeft / plan.timerSeconds) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-2xl rounded-2xl bg-[#14110E] border border-[#3B3126] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#2A231C] flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono-spec uppercase tracking-[0.22em] text-[#D4A253]">
              Atelier Prep Mode · {servings}× {servings === 1 ? 'Serving' : 'Servings'}
            </p>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#F6EFE4]">
              {lab.customName}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-[#1F1A15] hover:bg-[#2C251E] text-[#B9AA96] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Interactive Shake / Stir Timer */}
          <div className="rounded-xl bg-[#1B1612] border border-[#342B22] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#120F0C] border-2 border-[#D4A253] flex items-center justify-center font-mono-spec text-base font-semibold text-[#F4ECE0]">
                {secondsLeft}s
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#EFE5D7]">
                  <Timer className="w-3.5 h-3.5 text-[#D4A253]" />
                  {plan.timerLabel} Timer
                </div>
                <p className="text-[11px] text-[#9A8B7A]">
                  {secondsLeft === 0
                    ? 'Done! Strain immediately.'
                    : `Target ${plan.timerSeconds} seconds for ideal chill & dilution`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4A253] hover:bg-[#E1B266] text-[#120F0B] text-xs font-semibold cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Pause' : secondsLeft === 0 ? 'Restart' : 'Start'}
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(plan.timerSeconds);
                }}
                className="p-2 rounded-lg bg-[#120F0C] border border-[#332A21] text-[#B9AA96] hover:text-[#F4ECE0] cursor-pointer"
                title="Reset timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#100D0B] overflow-hidden">
              <div
                className="h-full bg-[#D4A253] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Scaled Ingredients */}
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-[#8E806F] mb-2">
              Measured Ingredients ({unit.toUpperCase()})
            </h4>
            <div className="rounded-xl bg-[#100D0B] border border-[#262019] divide-y divide-[#1E1914]">
              {lines.map((l, i) => (
                <div key={i} className="px-4 py-2.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-[#EAE0D2]">{l.name}</span>
                  <span className="font-mono-spec text-xs text-[#DFBA76] shrink-0">{l.amount}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Checklist */}
          <div>
            <h4 className="text-[10px] uppercase tracking-[0.2em] text-[#8E806F] mb-2">
              Technique Checklist
            </h4>
            <div className="space-y-2">
              {plan.steps.map((step, idx) => {
                const checked = doneSteps.includes(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => toggleStep(idx)}
                    className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition cursor-pointer ${
                      checked
                        ? 'bg-[#181D15] border-[#7E9A68]/50 text-[#A9BE99] line-through'
                        : 'bg-[#16120F] border-[#2A231C] text-[#E6D9C7] hover:border-[#463B30]'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        checked
                          ? 'bg-[#7E9A68] border-[#7E9A68] text-[#0D0B09]'
                          : 'border-[#4A3E32]'
                      }`}
                    >
                      {checked ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : (
                        <span className="text-[10px] font-mono-spec text-[#8E806F]">{idx + 1}</span>
                      )}
                    </div>
                    <span className="text-xs leading-relaxed">{step}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
