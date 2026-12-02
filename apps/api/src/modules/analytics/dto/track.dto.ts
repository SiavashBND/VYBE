import { IsIn, IsOptional, IsString } from 'class-validator';

export class TrackClickDto {
  @IsIn(['CLICK_CONTACT', 'CLICK_BOOKING']) type!: 'CLICK_CONTACT' | 'CLICK_BOOKING';
  @IsOptional() @IsString() businessId?: string;
  @IsOptional() @IsString() eventId?: string;
  /** e.g. "phone" | "instagram" | "booking" | "ticket" | "service:<id>" */
  @IsOptional() @IsString() target?: string;
}
