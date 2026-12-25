import { Global, Module } from '@nestjs/common';
import { EmailCodesService } from './email-codes.service';
import { MailService } from './mail.service';

@Global()
@Module({
  providers: [MailService, EmailCodesService],
  exports: [MailService, EmailCodesService],
})
export class MailModule {}
