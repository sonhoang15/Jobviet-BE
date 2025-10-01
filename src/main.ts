import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  console.log('MongoDB URL:', process.env.DATABASE_URL);
  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: 'http://localhost:3000', // URL của frontend
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 8000);
}
bootstrap();
