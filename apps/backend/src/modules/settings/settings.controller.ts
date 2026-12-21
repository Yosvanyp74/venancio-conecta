import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { SettingsService } from './settings.service';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Public()
  @Get('public')
  @ApiOperation({ summary: 'Ajustes públicos de la plataforma' })
  async getPublic() {
    const s = await this.settings.getPlatformSettings();
    return {
      platformName: s.platformName,
      platformDescription: s.platformDescription,
      cityName: s.cityName,
      cityState: s.cityState,
      citySlogan: s.citySlogan,
      contactEmail: s.contactEmail,
      supportPhone: s.supportPhone,
      maxImagesPerListing: s.maxImagesPerListing,
    };
  }
}
