import type { CheckQuestion } from '@/components';

export const CHECK: readonly CheckQuestion[] = [
  {
    q: 'Co je mRNA?',
    options: ['Kopie celé DNA buňky, kterou buňka předá dceřiným buňkám', 'Pracovní opis jednoho genu, podle kterého ribozom skládá bílkovinu', 'Hotová bílkovina, kterou ribozom složil z aminokyselin'],
    correct: 1,
    explain: 'V jádře se gen přepíše do mRNA (transkripce). Ta putuje k ribozomu, který podle ní skládá bílkovinu (translace).',
  },
  {
    q: 'Kolik bází tvoří jeden kodon?',
    options: ['Jedna', 'Tři', 'Deset'],
    correct: 1,
    explain:
      'Ribozom čte mRNA po trojicích bází – kodonech. Kodonů je 64 a kódují 20 aminokyselin a signál stop, takže jedna aminokyselina má často víc kodonů.',
  },
  {
    q: 'Co se stane s introny?',
    options: ['Přepíšou se do RNA a přeloží do bílkoviny stejně jako exony', 'Do RNA se vůbec nepřepíšou – polymeráza je přeskočí', 'Přepíšou se do RNA, ale sestřih je vystřihne a exony spojí'],
    correct: 2,
    explain: 'Gen se do RNA přepíše celý i s introny. Sestřih je pak vystřihne a do bílkoviny se překládá jen hotová mRNA ze spojených exonů.',
  },
];
