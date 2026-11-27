import { fileURLToPath } from 'node:url';
import type { DataSourceOptions } from 'typeorm';

export function databaseOptions(url: string): DataSourceOptions {
  const sourceDirectory = fileURLToPath(new URL('../', import.meta.url));
  const globRoot = sourceDirectory.replaceAll('\\', '/');

  return {
    type: 'postgres',
    url,
    entities: [`${globRoot}**/*.entity.js`],
    migrations: [`${globRoot}database/migrations/*.js`],
    synchronize: false,
  };
}
