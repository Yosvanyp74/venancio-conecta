import { addDaysToKey, dayKeyInTz, isValidTimeZone, startOfZonedDay } from './timezone';

describe('timezone utils', () => {
  it('validates IANA zones', () => {
    expect(isValidTimeZone('America/Sao_Paulo')).toBe(true);
    expect(isValidTimeZone('America/Manaus')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
  });

  it('computes the local day of an instant', () => {
    // 02:30 UTC del 20/12 sigue siendo 19/12 en Brasilia (UTC-3)
    const instant = new Date('2026-12-20T02:30:00Z');
    expect(dayKeyInTz(instant, 'America/Sao_Paulo')).toBe('2026-12-19');
    expect(dayKeyInTz(instant, 'UTC')).toBe('2026-12-20');
  });

  it('finds the start of a local day in UTC', () => {
    expect(startOfZonedDay('2026-12-19', 'America/Sao_Paulo').toISOString()).toBe('2026-12-19T03:00:00.000Z');
    expect(startOfZonedDay('2026-12-19', 'America/Manaus').toISOString()).toBe('2026-12-19T04:00:00.000Z');
    expect(startOfZonedDay('2026-12-19', 'UTC').toISOString()).toBe('2026-12-19T00:00:00.000Z');
  });

  it('adds calendar days across month and year boundaries', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysToKey('2026-12-20', -29)).toBe('2026-11-21');
  });
});
