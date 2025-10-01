import { Controller, Get, Post, Body, Param, Query, InternalServerErrorException } from '@nestjs/common';
import { JobsService } from './job.service';
import { Job } from './job.schema';

@Controller('jobs')
export class JobsController {
    constructor(private readonly jobsService: JobsService) { }

    @Get()
    async findAll(): Promise<Job[]> {
        return this.jobsService.findAll();
    }

    @Get('search')
    async searchJobs(
        @Query('keyword') keyword?: string,
        @Query('location') location?: string,
        @Query('level') level?: string
    ) {
        try {
            const jobs = await this.jobsService.search({ keyword, location, level });
            return jobs;
        } catch (err) {
            console.error(err);
            throw new InternalServerErrorException('Internal server error');
        }
    }

    @Get(':id')
    async findOne(@Param('id') id: string): Promise<Job> {
        return this.jobsService.findById(id);
    }



}
