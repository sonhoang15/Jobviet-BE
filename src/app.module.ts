import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JobsModule } from './job/job.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // <-- load .env
    MongooseModule.forRoot(process.env.DATABASE_URL!, {
      dbName: 'magus_crawl',
    }),
    JobsModule,
  ],
})
export class AppModule { }
