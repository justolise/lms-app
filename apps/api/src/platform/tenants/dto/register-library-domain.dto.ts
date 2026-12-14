import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class RegisterLibraryDomainDto {
  @IsOptional()
  @IsString()
  @MaxLength(253)
  @Matches(/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i)
  hostname?: string;
}
