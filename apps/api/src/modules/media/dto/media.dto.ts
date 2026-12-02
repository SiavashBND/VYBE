import { IsBoolean, IsIn, IsOptional, IsString, Matches } from 'class-validator';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export class RequestUploadDto {
  @IsIn(IMAGE_TYPES) contentType!: (typeof IMAGE_TYPES)[number];
}

export class CompleteUploadDto {
  @Matches(/^uploads\/[\w-]+\/[\w-]+\.(jpg|png|webp)$/) key!: string;
  @IsOptional() @IsBoolean() setAsCover?: boolean;
}

export class LocalUploadQuery {
  @IsString() exp!: string;
  @IsString() sig!: string;
}
