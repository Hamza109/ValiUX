import { BadRequestException, UnprocessableEntityException, ValidationError } from '@nestjs/common';
import { API_ERROR_CODES } from '@ux-validator/shared-types';

export function validationExceptionFactory(errors: ValidationError[]) {
  const isFigmaPatError = errors.some((error) => error.property === 'personalAccessToken');
  if (isFigmaPatError) {
    return new UnprocessableEntityException({
      code: API_ERROR_CODES.FIGMA_TOKEN_INVALID,
      message: 'Personal access token is invalid or malformed.',
    });
  }

  const messages = errors.flatMap((error) =>
    error.constraints ? Object.values(error.constraints) : [],
  );

  return new BadRequestException({
    code: API_ERROR_CODES.VALIDATION_ERROR,
    message: messages.join(', ') || 'Validation failed',
    details: messages,
  });
}
