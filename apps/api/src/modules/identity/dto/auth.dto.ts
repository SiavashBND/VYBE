import { IsString, Matches, MaxLength } from 'class-validator';

export class RequestOtpDto {
  @IsString() @MaxLength(20) phone!: string;
}

export class VerifyOtpDto {
  @IsString() @MaxLength(20) phone!: string;
  @Matches(/^[0-9۰-۹]{5}$/, { message: 'code must be 5 digits' }) code!: string;
}
