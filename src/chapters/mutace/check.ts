import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Záměna jedné báze v genu HBB (A→T) způsobuje srpkovitou anémii. Jak se takové mutaci říká?',
    options: ['Posun čtecího rámce – další kodony se čtou posunutě', 'Tichá mutace – kodon se změní, aminokyselina ne', 'Záměnová (missense) – jedna aminokyselina se změní na jinou'],
    correct: 2,
    explain:
      'Kodon GAG (kyselina glutamová) se změní na GTG (valin). Bílkovina se liší jedinou aminokyselinou, a přesto se při nedostatku kyslíku shlukuje do vláken.',
  },
  {
    q: 'Co udělá s bílkovinou ztráta jedné báze uprostřed genu?',
    options: ['Nic – buňka chybějící bázi při čtení přeskočí', 'Změní jen jednu aminokyselinu, zbytek bílkoviny zůstane stejný', 'Posune čtecí rámec – další kodony se čtou špatně a obvykle brzy přijde stop'],
    correct: 2,
    explain:
      'Ribozom čte po trojicích. Když jedna báze chybí, posunou se všechny další trojice, změní se celý zbytek bílkoviny a většinou se brzy objeví předčasný stop kodon.',
  },
  {
    q: 'Vede každá mutace k nemoci?',
    options: ['Ano – každá změna báze pokazí nějakou bílkovinu', 'Ne – většina padne mimo geny nebo nic nezmění', 'Jen mutace v mitochondriální DNA'],
    correct: 1,
    explain:
      'Bílkoviny kóduje jen malá část genomu a i v genu bývá záměna tichá. Jen málo mutací poškodí důležitou bílkovinu nebo její vypínač.',
  },
];
