import { IsEmail, MaxLength } from 'class-validator';

// For endpoints that only need an email: resend verification, forgot password
export class EmailDto {
  @IsEmail()
  @MaxLength(255)
  email: string;
}
