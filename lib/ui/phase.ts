import type { Palette } from '@/constants/theme';
import type { Confidence, Phase } from '@/lib/cycle/engine';

export function phaseColors(p: Palette, phase: Phase): { fg: string; bg: string } {
  switch (phase) {
    case 'menstrual':
      return { fg: p.phase.menstrual, bg: p.phase.menstrualSoft };
    case 'follicular':
      return { fg: p.phase.follicular, bg: p.phase.follicularSoft };
    case 'fertile':
      return { fg: p.phase.fertile, bg: p.phase.fertileSoft };
    case 'luteal':
      return { fg: p.phase.luteal, bg: p.phase.lutealSoft };
    case 'late':
      return { fg: p.caution, bg: p.cautionSoft };
    default:
      return { fg: p.textMuted, bg: p.surfaceMuted };
  }
}

export const PHASE_TITLE: Record<Phase, string> = {
  menstrual: 'Period',
  follicular: 'Follicular phase',
  fertile: 'Estimated fertile window',
  luteal: 'Luteal phase',
  late: 'Period later than estimated',
  unknown: 'Cycle not yet known',
};

export const PHASE_DESCRIPTION: Record<Phase, string> = {
  menstrual: 'Bleeding days. Energy can dip for some people — be gentle with yourself.',
  follicular: 'After your period and before estimated ovulation. Many people notice energy picking up.',
  fertile:
    'Around estimated ovulation. This is an estimate from your dates — it can’t confirm ovulation and must not be used as contraception.',
  luteal: 'After estimated ovulation. Some people notice PMS-type symptoms towards the end of this phase.',
  late: 'Cycles vary for many reasons, including stress, illness and travel. If there’s any chance of pregnancy, a test can help.',
  unknown: 'Log a period to see where you are in your cycle.',
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  low: 'Low confidence',
  medium: 'Medium confidence',
  high: 'Higher confidence',
};

export function confidenceTone(c: Confidence): 'caution' | 'primary' | 'positive' {
  return c === 'low' ? 'caution' : c === 'medium' ? 'primary' : 'positive';
}
