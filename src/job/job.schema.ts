import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ collection: 'jobs' }) // hoặc 'jobs' nếu bạn rename collection
export class Job extends Document {
    @Prop()
    title: string;

    @Prop()
    company: string;

    @Prop()
    location: string;

    @Prop({ unique: true })
    jobUrl: string;

    @Prop([String])
    tags: string[];

    @Prop()
    postDate: Date;

    @Prop()
    salary: string;

    @Prop()
    employmentType: string;

    @Prop()
    level: string;

    @Prop()
    deadline: string;

    @Prop()
    jobDescription: string;

    @Prop([String])
    requirements: string[];

    @Prop([String])
    benefits: string[];

    @Prop()
    companySize: string;

    @Prop()
    openPositions: string;

    @Prop({ default: Date.now })
    createdAt: Date;

    @Prop({ default: Date.now })
    updatedAt: Date;
}

export const JobSchema = SchemaFactory.createForClass(Job);
