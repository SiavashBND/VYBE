import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CursorQuery {
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/** Offset cursor (opaque base64). Fine for MVP list sizes. */
export function decodeCursor(c?: string): number {
  if (!c) return 0;
  const n = Number(Buffer.from(c, 'base64url').toString());
  return Number.isInteger(n) && n >= 0 ? n : 0;
}

export function page<T>(rows: T[], offset: number, limit: number): Page<T> {
  const hasMore = rows.length > limit;
  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    nextCursor: hasMore ? Buffer.from(String(offset + limit)).toString('base64url') : null,
  };
}
