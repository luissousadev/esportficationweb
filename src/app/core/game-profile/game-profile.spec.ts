import { COUNTRIES } from './countries';
import { GameProfile, ageOn, isGameProfile } from './game-profile';
import { parseDecimal } from '../platform/numbers';

const today = new Date(2026, 11, 26);
const valid: GameProfile = {
  birthDate: '1990-05-10',
  country: 'BR',
  gender: 'undisclosed',
  weightKg: 70.5,
  heightCm: 175,
  conditions: null,
};

describe('Game profile', () => {
  it.each([
    ['1990-12-25', 36],
    ['1990-12-26', 36],
    ['1990-12-27', 35],
    ['2023-02-30', null],
    ['', null],
  ])('should calculate the age for %s', (birthDate, age) => {
    expect(ageOn(birthDate, today)).toBe(age);
  });

  it.each([
    ['70,5', 70.5],
    ['70.5', 70.5],
    [' 175 ', 175],
    ['', null],
    ['-70', null],
    ['70kg', null],
  ])('should read "%s" as a number', (text, value) => {
    expect(parseDecimal(text)).toBe(value);
  });

  it('should list Brazil first and name the countries in Portuguese', () => {
    expect(COUNTRIES[0]).toEqual({ code: 'BR', name: 'Brasil' });
    expect(COUNTRIES[1].name).toBe('Afeganistão');
    expect(COUNTRIES.every(({ code, name }) => name !== code)).toBe(true);
    expect(new Set(COUNTRIES.map(({ name }) => name)).size).toBe(COUNTRIES.length);
  });

  it('should be complete only with the six valid answers', () => {
    expect(isGameProfile(valid, today)).toBe(true);
    expect(isGameProfile({ ...valid, conditions: 'Asma' }, today)).toBe(true);
    expect(isGameProfile({ ...valid, birthDate: '2027-01-01' }, today)).toBe(false);
    expect(isGameProfile({ ...valid, weightKg: 0 }, today)).toBe(false);
    expect(isGameProfile({ ...valid, heightCm: 1.75 }, today)).toBe(false);
    expect(isGameProfile({ ...valid, conditions: ' ' }, today)).toBe(false);
    expect(isGameProfile({ ...valid, conditions: undefined }, today)).toBe(false);
    expect(isGameProfile({ ...valid, country: undefined }, today)).toBe(false);
    expect(isGameProfile({ ...valid, country: 'XX' }, today)).toBe(false);
    expect(isGameProfile({ ...valid, gender: '' }, today)).toBe(false);
    expect(isGameProfile(null, today)).toBe(false);
  });
});
