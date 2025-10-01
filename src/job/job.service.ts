import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Job } from './job.schema';

@Injectable()
export class JobsService {
    constructor(@InjectModel(Job.name) private jobModel: Model<Job>) { }

    async findAll(): Promise<Job[]> {
        return this.jobModel.find().exec();
    }

    async findById(id: string): Promise<Job> {
        const job = await this.jobModel.findById(id).exec();
        if (!job) throw new Error('Job not found');
        return job;
    }

    async search(filters: { keyword?: string; location?: string; level?: string }): Promise<Job[]> {
        const query: any = {};
        const andConditions: Record<string, any>[] = [];

        if (filters.keyword) {
            const exactMatchRegex = new RegExp(`\\b${filters.keyword}\\b`, 'i');
            const fuzzyMatchRegex = new RegExp(filters.keyword, 'i');

            const keywordConditions = [
                { title: { $regex: exactMatchRegex } },
                { title: { $regex: fuzzyMatchRegex } },
                { company: { $regex: fuzzyMatchRegex } },
                { tags: { $in: [exactMatchRegex, fuzzyMatchRegex] } },
                { jobDescription: { $regex: fuzzyMatchRegex } }
            ];
            andConditions.push({ $or: keywordConditions });
        }

        if (filters.location) {
            const locationMapping: { [key: string]: RegExp } = {
                'hà nội': /ha\s*noi|hà\s*nội/i,
                'hồ chí minh': /ho\s*chi\s*minh|hồ\s*chí\s*minh|hcm|saigon|sài\s*gòn/i,
                'đà nẵng': /da\s*nang|đà\s*nẵng/i,
                'cần thơ': /can\s*tho|cần\s*thơ/i
            };

            const normalizedLocation = filters.location.toLowerCase();
            let locationCondition: Record<string, any>;

            if (locationMapping[normalizedLocation]) {
                locationCondition = { location: locationMapping[normalizedLocation] };
            } else {
                locationCondition = { location: { $regex: filters.location, $options: 'i' } };
            }

            andConditions.push(locationCondition);
        }

        if (filters.level) {
            const levelConditions = [
                { level: { $regex: filters.level, $options: 'i' } },
                { title: { $regex: filters.level, $options: 'i' } },
                { tags: { $in: [new RegExp(filters.level, 'i')] } }
            ];
            andConditions.push({ $or: levelConditions });
        }

        if (andConditions.length > 0) {
            if (andConditions.length === 1) {
                Object.assign(query, andConditions[0]);
            } else {
                query.$and = andConditions;
            }
        }

        try {
            return await this.jobModel.find(query).exec();
        } catch (error) {
            console.error('Search error:', error);
            throw error;
        }
    }
}
