import { IsIn } from 'class-validator';

export class UpdateLibraryDomainStatusDto {
  @IsIn(['ACTIVE', 'DISABLED'], {
    message: 'Status must be ACTIVE or DISABLED',
  })
  status!: 'ACTIVE' | 'DISABLED';
}
