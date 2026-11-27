import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { RootModule } from '../root/root.module.js';

const app = await NestFactory.create(RootModule, { logger: false });

try {
  const config = new DocumentBuilder()
    .setTitle('MuPol API')
    .setVersion('0.1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const output = new URL('../../openapi.json', import.meta.url);
  await writeFile(output, JSON.stringify(document, null, 2) + '\n');
} finally {
  await app.close();
}
