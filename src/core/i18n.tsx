import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from './types';

const STORAGE_KEY = 'vel:lang';

const uz: Record<string, string> = {
  'app.title': 'Virtual elektronika laboratoriyasi',
  'nav.home': 'Bosh sahifa',
  'common.print': 'Hisobotni chop etish',
  'common.language': 'Til',
  'common.close': 'Yopish',
  'common.check': 'Tekshirish',
  'common.measure': 'O‘lchash',
  'common.reset': 'Tozalash',
  'common.ok': 'Yaxshi',
  'common.error': 'Xato',
  'common.warning': 'Ogohlantirish',
  'common.value': 'Qiymat',
  'common.details': 'Tafsilotlar',
  'common.open': 'Ochish',
  'common.comingSoon': 'Tez kunda',
  'labs.wheatstone.title': 'Uitston ko‘prigi',
  'labs.wheatstone.desc': 'Noma‘lum qarshilikni nolinchi balans usulida o‘lchash',
  'labs.vacuum-diode.title': 'Vakuumli diod',
  'labs.vacuum-diode.desc': 'Qizdirilgan katod/anodli lampada VAX',
  'labs.pn-diode.title': 'Yarim o‘tkazgichli diod',
  'labs.pn-diode.desc': 'p-n o‘tish VAXi va turli diodlarni solishtirish',
  'labs.led.title': 'Yorug‘lik diodlari',
  'labs.led.desc': 'LED VAXi va bo‘sag‘a kuchlanishlari',
  'labs.lc-oscillation.title': 'Erkin elektromagnit tebranishlar',
  'labs.lc-oscillation.desc': 'So‘nuvchi LC kontur',
  'labs.bjt-junctions.title': 'Tranzistorning diod xususiyatlari',
  'labs.bjt-junctions.desc': 'Tranzistor o‘tishlarini diod kabi tekshirish',
  'labs.logic-gates.title': 'Va, Yoki, Emas',
  'labs.logic-gates.desc': 'Mantiq elementlari va Bul algebrasi',
  'labs.ce-amplifier.title': 'Tranzistorli kuchaytirgich',
  'labs.ce-amplifier.desc': 'Umumiy emitterli kuchaytirish kaskadi',
  'labs.bjt-characteristics.title': 'Bipolyar tranzistor xarakteristikalari',
  'labs.bjt-characteristics.desc': 'Bipolyar tranzistor statik xarakteristikalari',
  'wheatstone.goal': '1 m sim bo‘ylab siljuvchi kontakt yordamida noma‘lum Rx qarshiligini o‘lchang.',
  'wheatstone.instructions': 'Manbani simning ikki uchiga ulang. Rx ni chap uchi bilan yuqori nuqta orasiga, o‘zgaruvchan R ni yuqori nuqta bilan o‘ng uch orasiga, galvanometrni yuqori nuqta bilan kontakt orasiga ulang. Kontaktni yoki R ni o‘zgartirib galvanometrni nolga keltiring.',
  'wheatstone.stand': 'Stend',
  'wheatstone.controls': 'Boshqaruv',
  'wheatstone.results': 'Natijalar',
  'wheatstone.sourceVoltage': 'Manba kuchlanishi',
  'wheatstone.contactPosition': 'Kontakt holati',
  'wheatstone.variableR': 'O‘zgaruvchan R',
  'wheatstone.unknownRx': 'Noma‘lum Rx',
  'wheatstone.galvanometer': 'Galvanometr',
  'wheatstone.wire': '1 m sim',
  'wheatstone.s1': 's1',
  'wheatstone.s2': 's2',
  'wheatstone.selectTerminal': 'Klemmani tanlang',
  'wheatstone.wireHint': 'Birinchi klemmani bosing, so‘ng ikkinchi klemmaga bosing. Simni o‘chirish uchun unga bosing.',
  'wheatstone.clearWires': 'Simlarni tozalash',
  'wheatstone.checkWiring': 'Ulanishni tekshirish',
  'wheatstone.measure': 'Balanslash va o‘lchash',
  'wheatstone.reference': 'Nishon sxema',
  'wheatstone.galvVoltage': 'Galvanometr kuchlanishi',
  'wheatstone.galvCurrent': 'Galvanometr toki',
  'wheatstone.currents': 'Toklar',
  'wheatstone.branch.rxCurrent': 'Rx kolvari toki',
  'wheatstone.branch.rCurrent': 'O‘zgaruvchan R (dekada) toki',
  'wheatstone.branch.galvCurrent': 'Galvanometr toki',
  'wheatstone.branch.wireLeft': 'Simning chap kolvari',
  'wheatstone.branch.wireRight': 'Simning o‘ng kolvari',
  'wheatstone.decadeLimitInfo': '250 mA cheklovi qarshiliklar dekadasi (o‘zgaruvchan R) tokiga tegishli.',
  'wheatstone.status': 'Holat',
  'wheatstone.status.ok': 'Ulanish to‘g‘ri',
  'wheatstone.status.incorrect': 'Ulanish noto‘g‘ri',
  'wheatstone.status.balanced': 'Balansda',
  'wheatstone.status.notBalanced': 'Balansda emas',
  'wheatstone.err.sourceAcross': 'Manba simning ikkala uchiga ulanmagan.',
  'wheatstone.err.rxLink': 'Rx noto‘g‘ri ulangan: chap sim uchi va yuqori nuqta orasida bo‘lishi kerak.',
  'wheatstone.err.rLink': 'O‘zgaruvchan R noto‘g‘ri ulangan: o‘ng sim uchi va yuqori nuqta orasida bo‘lishi kerak.',
  'wheatstone.err.galvLink': 'Galvanometr noto‘g‘ri ulangan: yuqori nuqta va kontakt orasida bo‘lishi kerak.',
  'wheatstone.err.short': 'Manba qisqa ulangan.',
  'wheatstone.err.position': 'Kontakt sim chetlaridan uzoqroqda bo‘lsin.',
  'wheatstone.err.rValue': 'R qiymati 1 Ω dan kichik bo‘lmasin.',
  'wheatstone.err.decadeCurrent': 'O‘zgaruvchan R (dekada) toki 250 mA dan oshdi.',
  'wheatstone.err.voltage': 'U <= 2 V shartiga rioya qiling.',
  'wheatstone.measuredRx': 'O‘lchangan Rx',
  'wheatstone.trueRx': 'Haqiqiy Rx',
  'wheatstone.errorPercent': 'Xato',
  'wheatstone.col.name': 'Parametr',
  'wheatstone.col.value': 'Qiymat',
  'wheatstone.col.unit': 'Birlik',
  'wheatstone.s1Length': 'chap kesim',
  'wheatstone.s2Length': 'o‘ng kesim',
  'wheatstone.method1': 'Usul 1: kontaktni harakatlantirib balanslang',
  'wheatstone.method2': 'Usul 2: kontaktni 50 cm ga qo‘ying va R ni tanlang',
};

const ru: Record<string, string> = {
  'app.title': 'Виртуальная лаборатория электроники',
  'nav.home': 'Главная',
  'common.print': 'Печать отчёта',
  'common.language': 'Язык',
  'common.close': 'Закрыть',
  'common.check': 'Проверить',
  'common.measure': 'Измерить',
  'common.reset': 'Очистить',
  'common.ok': 'Хорошо',
  'common.error': 'Ошибка',
  'common.warning': 'Предупреждение',
  'common.value': 'Значение',
  'common.details': 'Подробности',
  'common.open': 'Открыть',
  'common.comingSoon': 'Скоро',
  'labs.wheatstone.title': 'Мост Уитстона',
  'labs.wheatstone.desc': 'Измерение неизвестного сопротивления нулевым методом',
  'labs.vacuum-diode.title': 'Вакуумный диод',
  'labs.vacuum-diode.desc': 'ВАХ накалённого диода',
  'labs.pn-diode.title': 'Полупроводниковый диод',
  'labs.pn-diode.desc': 'ВАХ p-n перехода и сравнение диодов',
  'labs.led.title': 'Светодиоды',
  'labs.led.desc': 'ВАХ LED и пороговые напряжения',
  'labs.lc-oscillation.title': 'Свободные электромагнитные колебания',
  'labs.lc-oscillation.desc': 'Затухающий колебательный контур',
  'labs.bjt-junctions.title': 'Диодные свойства транзистора',
  'labs.bjt-junctions.desc': 'Переходы транзистора как диоды',
  'labs.logic-gates.title': 'И, ИЛИ, НЕ',
  'labs.logic-gates.desc': 'Логические элементы и булева алгебра',
  'labs.ce-amplifier.title': 'Транзисторный усилитель',
  'labs.ce-amplifier.desc': 'Каскад с общим эмиттером',
  'labs.bjt-characteristics.title': 'Характеристики биполярного транзистора',
  'labs.bjt-characteristics.desc': 'Статические характеристики биполярного транзистора',
  'wheatstone.goal': 'Измерьте неизвестное Rx по длине провода с подвижным контактом.',
  'wheatstone.instructions': 'Подключите источник к обоим концам провода. Rx — между левым концом и верхней точкой, переменное R — между верхней точкой и правым концом, гальванометр — между верхней точкой и контактом. Меняйте контакт или R до нуля гальванометра.',
  'wheatstone.stand': 'Стенд',
  'wheatstone.controls': 'Управление',
  'wheatstone.results': 'Результаты',
  'wheatstone.sourceVoltage': 'Напряжение источника',
  'wheatstone.contactPosition': 'Положение контакта',
  'wheatstone.variableR': 'Переменное R',
  'wheatstone.unknownRx': 'Неизвестное Rx',
  'wheatstone.galvanometer': 'Гальванометр',
  'wheatstone.wire': 'Провод 1 м',
  'wheatstone.s1': 's1',
  'wheatstone.s2': 's2',
  'wheatstone.selectTerminal': 'Выберите клемму',
  'wheatstone.wireHint': 'Нажмите первую клемму, затем вторую. Нажмите на провод, чтобы удалить его.',
  'wheatstone.clearWires': 'Удалить провода',
  'wheatstone.checkWiring': 'Проверить соединение',
  'wheatstone.measure': 'Балансировка и измерение',
  'wheatstone.reference': 'Опорная схема',
  'wheatstone.galvVoltage': 'Напряжение гальванометра',
  'wheatstone.galvCurrent': 'Ток гальванометра',
  'wheatstone.currents': 'Токи',
  'wheatstone.branch.rxCurrent': 'Ток плеча Rx',
  'wheatstone.branch.rCurrent': 'Ток переменного R (декады)',
  'wheatstone.branch.galvCurrent': 'Ток гальванометра',
  'wheatstone.branch.wireLeft': 'Левое плечо провода',
  'wheatstone.branch.wireRight': 'Правое плечо провода',
  'wheatstone.decadeLimitInfo': 'Предел 250 мА относится к току декады переменного R.',
  'wheatstone.status': 'Состояние',
  'wheatstone.status.ok': 'Соединение верное',
  'wheatstone.status.incorrect': 'Соединение неверное',
  'wheatstone.status.balanced': 'Баланс',
  'wheatstone.status.notBalanced': 'Нет баланса',
  'wheatstone.err.sourceAcross': 'Источник не подключён к обоим концам провода.',
  'wheatstone.err.rxLink': 'Rx подключён неверно: нужен между левым концом провода и верхней точкой.',
  'wheatstone.err.rLink': 'Переменное R подключено неверно: нужен между правым концом провода и верхней точкой.',
  'wheatstone.err.galvLink': 'Гальванометр подключён неверно: нужен между верхней точкой и контактом.',
  'wheatstone.err.short': 'Источник замкнут накоротко.',
  'wheatstone.err.position': 'Контакт должен быть дальше от краёв провода.',
  'wheatstone.err.rValue': 'R не должно быть меньше 1 Ом.',
  'wheatstone.err.decadeCurrent': 'Ток переменного R (декады) превысил 250 мА.',
  'wheatstone.err.voltage': 'Соблюдайте условие U <= 2 В.',
  'wheatstone.measuredRx': 'Измеренное Rx',
  'wheatstone.trueRx': 'Истинное Rx',
  'wheatstone.errorPercent': 'Погрешность',
  'wheatstone.col.name': 'Параметр',
  'wheatstone.col.value': 'Значение',
  'wheatstone.col.unit': 'Единица',
  'wheatstone.s1Length': 'левый участок',
  'wheatstone.s2Length': 'правый участок',
  'wheatstone.method1': 'Способ 1: меняйте контакт до баланса',
  'wheatstone.method2': 'Способ 2: поставьте контакт на 50 см и подберите R',
};

const en: Record<string, string> = {
  'app.title': 'Virtual Electronics Laboratory',
  'nav.home': 'Home',
  'common.print': 'Print report',
  'common.language': 'Language',
  'common.close': 'Close',
  'common.check': 'Check',
  'common.measure': 'Measure',
  'common.reset': 'Reset',
  'common.ok': 'OK',
  'common.error': 'Error',
  'common.warning': 'Warning',
  'common.value': 'Value',
  'common.details': 'Details',
  'common.open': 'Open',
  'common.comingSoon': 'Coming soon',
  'labs.wheatstone.title': 'Wheatstone bridge',
  'labs.wheatstone.desc': 'Measure unknown resistance by null balance',
  'labs.vacuum-diode.title': 'Vacuum diode',
  'labs.vacuum-diode.desc': 'Heated cathode/anode tube V-I curve',
  'labs.pn-diode.title': 'Semiconductor diode',
  'labs.pn-diode.desc': 'p-n junction V-I curve and diode comparison',
  'labs.led.title': 'Light-emitting diodes',
  'labs.led.desc': 'LED V-I curves and threshold voltages',
  'labs.lc-oscillation.title': 'Free electromagnetic oscillations',
  'labs.lc-oscillation.desc': 'Damped LC circuit',
  'labs.bjt-junctions.title': 'Transistor diode characteristics',
  'labs.bjt-junctions.desc': 'Transistor junctions tested as diodes',
  'labs.logic-gates.title': 'AND, OR, NOT',
  'labs.logic-gates.desc': 'Logic elements and Boolean algebra',
  'labs.ce-amplifier.title': 'Transistor amplifier',
  'labs.ce-amplifier.desc': 'Common-emitter amplifier stage',
  'labs.bjt-characteristics.title': 'Bipolar transistor characteristics',
  'labs.bjt-characteristics.desc': 'Bipolar transistor static characteristics',
  'wheatstone.goal': 'Measure unknown Rx using a 1 m wire with a sliding contact.',
  'wheatstone.instructions': 'Connect the source to both ends of the wire. Connect Rx between the left end and the top node, variable R between the top node and the right end, and the galvanometer between the top node and the contact. Adjust the contact or R until the galvanometer reads zero.',
  'wheatstone.stand': 'Stand',
  'wheatstone.controls': 'Controls',
  'wheatstone.results': 'Results',
  'wheatstone.sourceVoltage': 'Source voltage',
  'wheatstone.contactPosition': 'Contact position',
  'wheatstone.variableR': 'Variable R',
  'wheatstone.unknownRx': 'Unknown Rx',
  'wheatstone.galvanometer': 'Galvanometer',
  'wheatstone.wire': '1 m wire',
  'wheatstone.s1': 's1',
  'wheatstone.s2': 's2',
  'wheatstone.selectTerminal': 'Select terminal',
  'wheatstone.wireHint': 'Click the first terminal, then the second. Click a wire to remove it.',
  'wheatstone.clearWires': 'Clear wires',
  'wheatstone.checkWiring': 'Check wiring',
  'wheatstone.measure': 'Balance and measure',
  'wheatstone.reference': 'Reference schematic',
  'wheatstone.galvVoltage': 'Galvanometer voltage',
  'wheatstone.galvCurrent': 'Galvanometer current',
  'wheatstone.currents': 'Currents',
  'wheatstone.branch.rxCurrent': 'Rx arm current',
  'wheatstone.branch.rCurrent': 'Variable R (decade) current',
  'wheatstone.branch.galvCurrent': 'Galvanometer current',
  'wheatstone.branch.wireLeft': 'Left wire arm',
  'wheatstone.branch.wireRight': 'Right wire arm',
  'wheatstone.decadeLimitInfo': 'The 250 mA limit applies to the variable R decade current.',
  'wheatstone.status': 'Status',
  'wheatstone.status.ok': 'Wiring correct',
  'wheatstone.status.incorrect': 'Wiring incorrect',
  'wheatstone.status.balanced': 'Balanced',
  'wheatstone.status.notBalanced': 'Not balanced',
  'wheatstone.err.sourceAcross': 'Source is not connected across both wire ends.',
  'wheatstone.err.rxLink': 'Rx is wired incorrectly: it must sit between the left wire end and the top node.',
  'wheatstone.err.rLink': 'Variable R is wired incorrectly: it must sit between the right wire end and the top node.',
  'wheatstone.err.galvLink': 'Galvanometer is wired incorrectly: it must sit between the top node and the contact.',
  'wheatstone.err.short': 'Source is shorted.',
  'wheatstone.err.position': 'Keep the contact away from the wire ends.',
  'wheatstone.err.rValue': 'R must not be below 1 Ω.',
  'wheatstone.err.decadeCurrent': 'Variable R (decade) current exceeded 250 mA.',
  'wheatstone.err.voltage': 'Keep U <= 2 V.',
  'wheatstone.measuredRx': 'Measured Rx',
  'wheatstone.trueRx': 'True Rx',
  'wheatstone.errorPercent': 'Error',
  'wheatstone.col.name': 'Parameter',
  'wheatstone.col.value': 'Value',
  'wheatstone.col.unit': 'Unit',
  'wheatstone.s1Length': 'left segment',
  'wheatstone.s2Length': 'right segment',
  'wheatstone.method1': 'Method 1: move the contact to balance',
  'wheatstone.method2': 'Method 2: set contact to 50 cm and choose R',
};

export const dictionaries: Record<Lang, Record<string, string>> = { uz, ru, en };

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function initialLang(): Lang {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'uz' || raw === 'ru' || raw === 'en') return raw;
  } catch {
    // ignore
  }
  return 'uz';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const value = useMemo<I18nValue>(() => {
    const t = (key: string, params?: Record<string, string | number>) => {
      let text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
      if (params) {
        for (const [name, val] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(val));
        }
      }
      return text;
    };
    const setLang = (next: Lang) => {
      setLangState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
    };
    return { lang, setLang, t };
  }, [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
