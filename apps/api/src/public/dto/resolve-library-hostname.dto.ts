import { IsString, Matches, MaxLength } from 'class-validator';

export class ResolveLibraryHostnameDto {
  @IsString()
  @MaxLength(253)
  @Matches(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.complace\.co\.ke$/)
  hostname!: string;
}
