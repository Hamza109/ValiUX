import { HttpException, HttpStatus } from '@nestjs/common';

export function throwNotImplemented(feature: string): never {
  throw new HttpException(
    {
      code: 'NOT_IMPLEMENTED',
      message: `${feature} is not yet available.`,
    },
    HttpStatus.NOT_IMPLEMENTED,
  );
}
