import {
  Body,
  Controller,
  Get,
  HttpCode,
  Module,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AppThrottlerGuard } from '../common/throttler.guard.js';
import type { Request } from 'express';
import { normalizeIp } from '../common/ip.util.js';
import { DnsQueryDto, GeoIpQueryDto, PortCheckDto } from './utils.dto.js';
import { UtilsService } from './utils.service.js';

/** IP del cliente (Express ya aplica X-Forwarded-For según "trust proxy"). */
function clientIp(req: Request): string {
  return normalizeIp(req.ip ?? req.socket.remoteAddress ?? '');
}

@Controller('utils')
export class UtilsController {
  constructor(private readonly utils: UtilsService) {}

  @Get('my-ip')
  myIp(@Req() req: Request) {
    return {
      ip: clientIp(req),
      userAgent: req.headers['user-agent'] ?? '',
    };
  }

  @Post('port-check')
  @HttpCode(200)
  @UseGuards(AppThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  portCheck(@Body() dto: PortCheckDto) {
    return this.utils.checkPorts(dto.host, dto.ports);
  }

  @Get('dns')
  dns(@Query() query: DnsQueryDto) {
    return this.utils.dnsLookup(query.name, query.type ?? 'A');
  }

  @Get('geoip')
  geoip(@Query() query: GeoIpQueryDto, @Req() req: Request) {
    return this.utils.geoIp(query.ip || undefined, clientIp(req));
  }
}

@Module({
  controllers: [UtilsController],
  providers: [UtilsService],
})
export class UtilsModule {}
