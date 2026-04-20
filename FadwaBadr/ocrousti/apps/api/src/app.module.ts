import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { StoresModule } from './modules/stores/stores.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { MenusModule } from './modules/menus/menus.module';
import { ModifiersModule } from './modules/modifiers/modifiers.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ReceiptsModule } from './modules/receipts/receipts.module';
import { KitchenModule } from './modules/kitchen/kitchen.module';
import { PrintersModule } from './modules/printers/printers.module';
import { ShiftsModule } from './modules/shifts/shifts.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditModule } from './modules/audit/audit.module';
import { SettingsModule } from './modules/settings/settings.module';
import { HealthController } from './common/health/health.controller';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    // ─── Config (global) ──────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // ─── Rate limiting ────────────────────────────────────────────────────
    ThrottlerModule.forRoot([
      { name: 'short',  ttl: 1000,  limit: 20  },
      { name: 'medium', ttl: 10000, limit: 100 },
    ]),

    // ─── BullMQ (global) ─────────────────────────────────────────────────
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.getOrThrow<string>('REDIS_URL'),
          lazyConnect: true,
          maxRetriesPerRequest: null,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: { age: 86400 },
          removeOnFail: false,
        },
      }),
    }),

    // ─── Infrastructure ───────────────────────────────────────────────────
    PrismaModule,

    // ─── Feature modules ─────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    StoresModule,
    CatalogModule,
    MenusModule,
    ModifiersModule,
    OrdersModule,
    PaymentsModule,
    ReceiptsModule,
    KitchenModule,
    PrintersModule,
    ShiftsModule,
    ReportsModule,
    AuditModule,
    SettingsModule,
  ],
  controllers: [HealthController],
  providers: [
    // JWT guard applied globally — use @Public() decorator to bypass
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
