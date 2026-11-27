import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/database-options.js';
import { RootModule } from './root/root.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        ...databaseOptions(configService.getOrThrow<string>('DATABASE_URL')),
        autoLoadEntities: true,
      }),
    }),
    RootModule,
  ],
})
export class AppModule {}
