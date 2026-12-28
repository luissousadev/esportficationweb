import { GameProfile, ageOn, isGameProfile, parseDecimal } from './game-profile';

const today = new Date(2026, 11, 26);
const valid: GameProfile = {
  birthDate: '1990-05-10',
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

  it('should be complete only with the four valid answers', () => {
    expect(isGameProfile(valid, today)).toBe(true);
    expect(isGameProfile({ ...valid, conditions: 'Asma' }, today)).toBe(true);
    expect(isGameProfile({ ...valid, birthDate: '2027-01-01' }, today)).toBe(false);
    expect(isGameProfile({ ...valid, weightKg: 0 }, today)).toBe(false);
    expect(isGameProfile({ ...valid, heightCm: 1.75 }, today)).toBe(false);
    expect(isGameProfile({ ...valid, conditions: ' ' }, today)).toBe(false);
    expect(isGameProfile({ ...valid, conditions: undefined }, today)).toBe(false);
    expect(isGameProfile(null, today)).toBe(false);
  });
});
