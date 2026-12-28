import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ResetPasswordDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @Matches(/^\d{6}$/, { message: 'Koden skal være 6 cifre' })
  code: string;

  // Same rule as when the user signs up (CreateUserDto)
  @IsString()
  @MinLength(8)
  password: string;
}
