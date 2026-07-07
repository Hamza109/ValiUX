import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateValidationDto {
  @ApiProperty({
    example: 'https://www.figma.com/design/abc123/My-Design?node-id=1-2',
    description: 'Figma design or frame URL with node-id',
    maxLength: 2048,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Figma URL must be a string' })
  @IsNotEmpty({ message: 'Figma URL is required' })
  @MaxLength(2048, { message: 'Figma URL must not exceed 2048 characters' })
  figmaUrl!: string;
}
