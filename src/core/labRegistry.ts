import { lazy } from 'react';
import type { LabManifest } from './types';

const WheatstoneLab = lazy(() => import('../labs/wheatstone/WheatstoneLab'));
const LedLab = lazy(() => import('../labs/led/LedLab'));
const PnDiodeLab = lazy(() => import('../labs/pn-diode/PnDiodeLab'));
const VacuumDiodeLab = lazy(() => import('../labs/vacuum-diode/VacuumDiodeLab'));
const BjtJunctionsLab = lazy(() => import('../labs/bjt-junctions/BjtJunctionsLab'));
const LogicGatesLab = lazy(() => import('../labs/logic-gates/LogicGatesLab'));
const LcOscillationLab = lazy(() => import('../labs/lc-oscillation/LcOscillationLab'));
const CeAmplifierLab = lazy(() => import('../labs/ce-amplifier/CeAmplifierLab'));
const BjtCharacteristicsLab = lazy(() => import('../labs/bjt-characteristics/BjtCharacteristicsLab'));

export const labs: LabManifest[] = [
  {
    id: 'wheatstone',
    order: 1,
    available: true,
    titleKey: 'labs.wheatstone.title',
    descriptionKey: 'labs.wheatstone.desc',
    Component: WheatstoneLab,
  },
  { id: 'vacuum-diode', order: 2, available: true, titleKey: 'labs.vacuum-diode.title', descriptionKey: 'labs.vacuum-diode.desc', Component: VacuumDiodeLab },
  { id: 'pn-diode', order: 3, available: true, titleKey: 'labs.pn-diode.title', descriptionKey: 'labs.pn-diode.desc', Component: PnDiodeLab },
  { id: 'led', order: 4, available: true, titleKey: 'labs.led.title', descriptionKey: 'labs.led.desc', Component: LedLab },
  { id: 'lc-oscillation', order: 5, available: true, titleKey: 'labs.lc-oscillation.title', descriptionKey: 'labs.lc-oscillation.desc', Component: LcOscillationLab },
  { id: 'bjt-junctions', order: 6, available: true, titleKey: 'labs.bjt-junctions.title', descriptionKey: 'labs.bjt-junctions.desc', Component: BjtJunctionsLab },
  { id: 'logic-gates', order: 7, available: true, titleKey: 'labs.logic-gates.title', descriptionKey: 'labs.logic-gates.desc', Component: LogicGatesLab },
  { id: 'ce-amplifier', order: 8, available: true, titleKey: 'labs.ce-amplifier.title', descriptionKey: 'labs.ce-amplifier.desc', Component: CeAmplifierLab },
  { id: 'bjt-characteristics', order: 9, available: true, titleKey: 'labs.bjt-characteristics.title', descriptionKey: 'labs.bjt-characteristics.desc', Component: BjtCharacteristicsLab },
];

export function getLab(id: string): LabManifest | undefined {
  return labs.find((lab) => lab.id === id);
}

export function sortedLabs(): LabManifest[] {
  return [...labs].sort((a, b) => a.order - b.order);
}
