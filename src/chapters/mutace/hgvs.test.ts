import { describe, expect, it } from 'vitest';
import { analyzeMutation, deleteRange, insertAt, substitute } from '@/lib/genetics/dna';
import { HBB_CDS, HBB_PRESETS } from '@/lib/genetics/genes';
import { describeDna, describeProtein, describeSilent, diffSeq, traditionalName } from './hgvs';

const preset = (id: string) => HBB_PRESETS.find((p) => p.id === id)!;

describe('zápis mutací podle HGVS', () => {
  it('HbS: c.20A>T, p.Glu7Val, tradičně Glu6Val', () => {
    const alt = preset('hbs').apply(HBB_CDS);
    const a = analyzeMutation(HBB_CDS, alt);
    expect(describeDna(HBB_CDS, alt)).toBe('c.20A>T');
    expect(describeProtein(a)).toBe('p.Glu7Val');
    expect(traditionalName(a)).toBe('Glu6Val');
  });

  it('HbC: c.19G>A, p.Glu7Lys', () => {
    const alt = preset('hbc').apply(HBB_CDS);
    const a = analyzeMutation(HBB_CDS, alt);
    expect(describeDna(HBB_CDS, alt)).toBe('c.19G>A');
    expect(describeProtein(a)).toBe('p.Glu7Lys');
    expect(traditionalName(a)).toBe('Glu6Lys');
  });

  it('β-talasémie kodon 39: c.118C>T, p.Gln40Ter', () => {
    const alt = preset('cd39').apply(HBB_CDS);
    const a = analyzeMutation(HBB_CDS, alt);
    expect(a.kind).toBe('nonsense');
    expect(describeDna(HBB_CDS, alt)).toBe('c.118C>T');
    expect(describeProtein(a)).toBe('p.Gln40Ter');
    expect(a.altProtein.length).toBe(39);
  });

  it('kodony 41/42: c.126_129delCTTT, p.Phe42LeufsTer19', () => {
    const alt = preset('fs4142').apply(HBB_CDS);
    const a = analyzeMutation(HBB_CDS, alt);
    expect(a.kind).toBe('frameshift');
    expect(describeDna(HBB_CDS, alt)).toBe('c.126_129delCTTT');
    expect(describeProtein(a)).toBe('p.Phe42LeufsTer19');
  });

  it('tichá záměna: c.9T>C, p.His3=', () => {
    const alt = preset('silent').apply(HBB_CDS);
    const a = analyzeMutation(HBB_CDS, alt);
    expect(a.kind).toBe('silent');
    expect(describeDna(HBB_CDS, alt)).toBe('c.9T>C');
    expect(describeSilent(HBB_CDS, alt, a.refProtein)).toBe('p.His3=');
  });

  it('delece a inzerce se posouvají ke 3′ konci, zdvojení se pozná', () => {
    // CTTTGAG (c.127–129 TTT): smazání prvního T se zapíše na posledním T
    expect(describeDna('ACTTTG', 'ACTTG')).toBe('c.5delT');
    expect(describeDna('ACTTG', 'ACTTTG')).toBe('c.4dupT');
    expect(describeDna('ACGT', 'ACAGT')).toBe('c.2_3insA');
    expect(describeDna('ACGTAC', 'ACAC')).toBe('c.3_4delGT');
    expect(diffSeq('AAA', 'AAA')).toBeNull();
  });

  it('více záměn najednou', () => {
    const alt = substitute(substitute(HBB_CDS, 19, 'T'), 8, 'C');
    expect(describeDna(HBB_CDS, alt)).toBe('c.[9T>C;20A>T]');
  });

  it('posun rámce vložením jedné báze vede k předčasnému STOP', () => {
    const alt = insertAt(HBB_CDS, 20, 'G');
    const a = analyzeMutation(HBB_CDS, alt);
    expect(a.kind).toBe('frameshift');
    expect(describeProtein(a)).toMatch(/^p\.[A-Z][a-z]{2}\d+[A-Z][a-z]{2}fsTer\d+$/);
    expect(a.altProtein.length).toBeLessThan(147);
  });

  it('smazání tří bází je delece bez posunu rámce', () => {
    const a = analyzeMutation(HBB_CDS, deleteRange(HBB_CDS, 18, 3));
    expect(a.kind).toBe('inframe-indel');
    expect(a.altProtein.length).toBe(146);
  });
});
