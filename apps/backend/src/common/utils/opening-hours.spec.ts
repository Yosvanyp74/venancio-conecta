import { openStatus } from './opening-hours';

const TZ = 'America/Sao_Paulo';
// 2027-01-04 es lunes; São Paulo va 3 horas por detrás de UTC.
const at = (day: number, time: string) => new Date(`2027-01-${String(3 + day).padStart(2, '0')}T${time}:00-03:00`);
const every = (open: string, close: string) =>
  Object.fromEntries(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => [d, { open, close }]));

describe('openStatus', () => {
  const shop = { monday: { open: '08:00', close: '18:00' }, friday: { open: '08:00', close: '12:00' }, sunday: { open: '08:00', close: '18:00', closed: true } };

  it('sin horario o con horas mal escritas no dice nada', () => {
    expect(openStatus(null, TZ)).toBeNull();
    expect(openStatus({}, TZ)).toBeNull();
    expect(openStatus({ monday: { open: '8h', close: 'tarde' } }, TZ)).toBeNull();
    expect(openStatus({ sunday: shop.sunday }, TZ)).toBeNull();
  });

  it('abierto hasta la hora de cierre, sin incluirla', () => {
    expect(openStatus(shop, TZ, at(1, '08:00'))).toEqual({ isOpen: true, changesAt: at(1, '18:00'), time: '18:00', day: 'today' });
    expect(openStatus(shop, TZ, at(1, '17:59'))?.isOpen).toBe(true);
    expect(openStatus(shop, TZ, at(1, '18:00'))?.isOpen).toBe(false);
  });

  it('cerrado: dice cuándo vuelve a abrir, también la semana siguiente', () => {
    expect(openStatus(shop, TZ, at(1, '07:00'))).toMatchObject({ isOpen: false, time: '08:00', day: 'today' });
    expect(openStatus(shop, TZ, at(1, '19:00'))).toMatchObject({ isOpen: false, time: '08:00', day: 'friday', changesAt: at(5, '08:00') });
    expect(openStatus(shop, TZ, at(4, '19:00'))).toMatchObject({ day: 'tomorrow' });
    expect(openStatus(shop, TZ, at(5, '13:00'))).toMatchObject({ isOpen: false, day: 'monday', changesAt: at(8, '08:00') });
    expect(openStatus(shop, TZ, at(7, '10:00'))).toMatchObject({ isOpen: false, day: 'tomorrow' });
  });

  it('el que cierra de madrugada sigue abierto pasada la medianoche, también del domingo al lunes', () => {
    const bar = { saturday: { open: '19:00', close: '02:00' }, sunday: { open: '19:00', close: '02:00' } };
    expect(openStatus(bar, TZ, at(6, '23:00'))).toMatchObject({ isOpen: true, time: '02:00', day: 'tomorrow' });
    expect(openStatus(bar, TZ, at(7, '01:00'))).toMatchObject({ isOpen: true, time: '02:00', day: 'today', changesAt: at(7, '02:00') });
    expect(openStatus(bar, TZ, at(8, '01:00'))).toMatchObject({ isOpen: true, time: '02:00', day: 'today', changesAt: at(8, '02:00') });
    expect(openStatus(bar, TZ, at(8, '02:00'))?.isOpen).toBe(false);
  });

  it('24 horas: no anuncia ningún cierre', () => {
    for (const hours of [every('00:00', '23:59'), every('00:00', '00:00')]) {
      expect(openStatus(hours, TZ, at(3, '23:59'))).toEqual({ isOpen: true, changesAt: null, time: null, day: null });
    }
  });

  it('usa la hora de la ciudad, no la del servidor', () => {
    const now = new Date('2027-01-04T10:30:00Z'); // 7:30 en São Paulo
    expect(openStatus(shop, TZ, now)?.isOpen).toBe(false);
    expect(openStatus(shop, 'UTC', now)?.isOpen).toBe(true);
  });
});
