import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PutFigmaConnectionDto {
  @ApiProperty({
    example: 'figd_xxxxxxxxxxxxxxxxxxxx',
    description: 'Figma personal access token (never returned in responses)',
    maxLength: 512,
  })
  @IsString({ message: 'Personal access token must be a string' })
  @IsNotEmpty({ message: 'Personal access token is required' })
  @MaxLength(512, { message: 'Personal access token must not exceed 512 characters' })
  personalAccessToken!: string;
}
