import { Body, Controller, Get, Headers, HttpCode, Logger, Param, Post, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser, Public, Roles } from '../../common/decorators';
import { JwtAuthGuard, RolesGuard } from '../../common/guards';
import { resolveLanguage } from '../../common/utils/language';
import { ListPaymentsDto, PayBannerDto, PayDto, PayHighlightDto, PayPlanDto, ReviewBannerDto, SubscribePlanDto } from './dto';
import { MercadoPagoClient } from './mercadopago.client';
import { PaymentKeyGuard } from './payment-key.guard';
import { validSignature, webhookSecret } from './mercadopago.config';
import { PaymentsService } from './payments.service';
import { SubscriptionsService } from './subscriptions.service';

type User = { id: string; role: string };

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('payments/admin')
export class PaymentsAdminController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Pagos recibidos (Admin)' })
  list(@Query() query: ListPaymentsDto) {
    return this.payments.listForAdmin(query);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'Renovaciones automáticas en curso (Admin)' })
  listSubscriptions() {
    return this.subscriptions.listForAdmin();
  }

  @Post('subscriptions/:businessId/cancel')
  @ApiOperation({ summary: 'Cancelar la renovación automática de un negocio (Admin)' })
  cancel(@Param('businessId') businessId: string, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.subscriptions.cancel(businessId, user, resolveLanguage(undefined, language));
  }

  @Post('banners/:id/review')
  @ApiOperation({ summary: 'Aprobar un banner pagado, o rechazarlo y devolver el pago (Admin)' })
  review(@Param('id') id: string, @Body() dto: ReviewBannerDto, @CurrentUser('id') adminId: string, @Headers('accept-language') language?: string) {
    return this.payments.reviewBanner(id, dto, adminId, resolveLanguage(undefined, language));
  }

  @Post(':id/refund')
  @ApiOperation({ summary: 'Devolver un pago y retirar lo que se dio (Admin)' })
  refund(@Param('id') id: string, @CurrentUser('id') adminId: string, @Headers('accept-language') language?: string) {
    return this.payments.refund(id, adminId, resolveLanguage(undefined, language));
  }
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly payments: PaymentsService,
    private readonly subscriptions: SubscriptionsService,
    private readonly mp: MercadoPagoClient,
  ) {}

  /** Mercado Pago espera la respuesta enseguida: se contesta y luego se consulta. Si algo falla, lo recoge la revisión periódica. */
  @Post('webhook')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @ApiOperation({ summary: 'Avisos de Mercado Pago (firmados)' })
  webhook(@Req() req: Request, @Headers('x-signature') signature?: string, @Headers('x-request-id') requestId?: string) {
    const body = (req.body ?? {}) as { type?: string; data?: { id?: string | number } };
    // La firma se calcula con el `data.id` de la dirección.
    const inUrl = req.query['data.id'];
    const dataId = typeof inUrl === 'string' ? inUrl : body.data?.id != null ? String(body.data.id) : undefined;
    if (!validSignature({ signature, requestId, dataId }, webhookSecret())) throw new UnauthorizedException();
    const type = body.type ?? (typeof req.query.type === 'string' ? req.query.type : undefined);
    void this.handle(type, dataId!).catch((error) => this.logger.warn(`Aviso ${type} ${dataId}: ${(error as Error).message}`));
    return { received: true };
  }

  private async handle(type: string | undefined, id: string) {
    // Pagos únicos. Sus avisos de tipo `payment` se ignoran: hablarían dos veces del mismo cobro con otro id.
    if (type === 'order') return this.payments.apply(await this.mp.payment(id));
    if (type === 'payment') {
      const payment = await this.mp.payment(id);
      if (this.subscriptions.isReference(payment.external_reference)) await this.subscriptions.applyPayment(payment);
      return;
    }
    if (type === 'subscription_preapproval') return this.subscriptions.syncByExternalId(id);
    if (type === 'subscription_authorized_payment') return this.subscriptions.applyCharge(id);
  }

  @Post('highlight')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pagar por destacar un anuncio o un empleo mío' })
  highlight(@Body() dto: PayHighlightDto, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.payments.payHighlight(dto, user, resolveLanguage(undefined, language));
  }

  @Post('banner')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pagar un banner de mi negocio (sale cuando la administración lo aprueba)' })
  banner(@Body() dto: PayBannerDto, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.payments.payBanner(dto, user, resolveLanguage(undefined, language));
  }

  @Post('plan')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pagar un mes de plan' })
  plan(@Body() dto: PayPlanDto, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.payments.payPlan(dto, user, resolveLanguage(undefined, language));
  }

  @Post('subscription')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Plan con renovación automática en la tarjeta' })
  subscribe(@Body() dto: SubscribePlanDto, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.subscriptions.subscribe(dto, user, resolveLanguage(undefined, language));
  }

  @Post('subscription/:businessId/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancelar la renovación automática (el plan sigue hasta su fecha de fin)' })
  cancel(@Param('businessId') businessId: string, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.subscriptions.cancel(businessId, user, resolveLanguage(undefined, language));
  }

  @Get('business/:businessId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pagos de mi negocio' })
  business(@Param('businessId') businessId: string, @CurrentUser() user: User) {
    return this.payments.forBusiness(businessId, user);
  }

  // ---- Página de pago abierta dentro de la app móvil ----

  @Post(':id/app-link')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Dirección temporal para pagar un plan dentro de la app, sin iniciar sesión en la página' })
  appLink(@Param('id') id: string, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.payments.appLink(id, user, resolveLanguage(undefined, language));
  }

  @Get('app/:id')
  @UseGuards(PaymentKeyGuard)
  @ApiOperation({ summary: 'Un pago, con su clave temporal (`X-Payment-Key`)' })
  async getWithKey(@Param('id') id: string, @CurrentUser() user: User & { email: string }) {
    return { ...(await this.payments.get(id, user)), payerEmail: user.email };
  }

  @Post('app/:id/pay')
  @UseGuards(PaymentKeyGuard)
  @ApiOperation({ summary: 'Pagar con la clave temporal (`X-Payment-Key`)' })
  async payWithKey(@Param('id') id: string, @Body() dto: PayDto, @CurrentUser() user: User & { email: string }, @Headers('accept-language') language?: string) {
    return { ...(await this.payments.pay(id, dto, user, resolveLanguage(undefined, language))), payerEmail: user.email };
  }

  @Post(':id/pay')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pagar con Pix (devuelve el QR) o con tarjeta' })
  pay(@Param('id') id: string, @Body() dto: PayDto, @CurrentUser() user: User, @Headers('accept-language') language?: string) {
    return this.payments.pay(id, dto, user, resolveLanguage(undefined, language));
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cómo quedó un pago mío (si está pendiente, se consulta a Mercado Pago)' })
  get(@Param('id') id: string, @CurrentUser() user: User) {
    return this.payments.get(id, user);
  }
}
