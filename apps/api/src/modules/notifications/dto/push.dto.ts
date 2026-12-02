import { Type } from 'class-transformer';
import { IsString, IsUrl, ValidateNested } from 'class-validator';

class PushKeys {
  @IsString() p256dh!: string;
  @IsString() auth!: string;
}

export class PushSubscribeDto {
  @IsUrl() endpoint!: string;
  @ValidateNested() @Type(() => PushKeys) keys!: PushKeys;
}

export class PushUnsubscribeDto {
  @IsUrl() endpoint!: string;
}
