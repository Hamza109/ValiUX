import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { LoginDto } from '../../../src/modules/auth/dto/login.dto';

describe('LoginDto', () => {
  it('rejects invalid email', async () => {
    const dto = plainToInstance(LoginDto, { email: 'bad', password: 'password123' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects short password', async () => {
    const dto = plainToInstance(LoginDto, { email: 'a@b.com', password: 'short' });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'password')).toBe(true);
  });

  it('accepts valid input', async () => {
    const dto = plainToInstance(LoginDto, { email: 'a@b.com', password: 'password123' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
