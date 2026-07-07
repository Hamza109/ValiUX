import { validate } from 'class-validator';
import { PutFigmaConnectionDto } from '../../../src/modules/figma/dto/put-figma-connection.dto';

describe('PutFigmaConnectionDto', () => {
  async function validateDto(token: string) {
    const dto = new PutFigmaConnectionDto();
    dto.personalAccessToken = token;
    return validate(dto);
  }

  it('accepts valid token', async () => {
    const errors = await validateDto('figd_valid_token_12345');
    expect(errors).toHaveLength(0);
  });

  it('rejects empty token', async () => {
    const errors = await validateDto('');
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rejects token over 512 chars', async () => {
    const errors = await validateDto(`figd_${'x'.repeat(513)}`);
    expect(errors.length).toBeGreaterThan(0);
  });
});
