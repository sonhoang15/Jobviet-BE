const { PrismaClient } = require('@prisma/client');
const crawlJobList = require('./crawlList');
const crawlJobDetail = require('./crawlDetail');

const prisma = new PrismaClient();

(async () => {
    const jobs = await crawlJobList();

    for (const job of jobs) {
        if (!job.jobUrl) continue;
        try {
            const details = await crawlJobDetail(job.jobUrl);

            const { error, blockedByCloudflare, rawHtml, ...jobDetails } = details;

            const jobForDb = {
                title: job.title || null,
                company: job.company || null,
                location: job.location || null,
                jobUrl: job.jobUrl,
                tags: Array.isArray(job.tags) ? job.tags : [],
                postDate: job.postDate ? new Date(job.postDate) : null,
                salary: job.salary || null,
                employmentType: job.employmentType || null,
                level: job.level || null,
                deadline: job.deadline ? new Date(job.deadline) : null,
                jobDescription: Array.isArray(jobDetails.jobDescription)
                    ? jobDetails.jobDescription.join("\n")
                    : (jobDetails.jobDescription || null),
                requirements: Array.isArray(jobDetails.requirements) ? jobDetails.requirements : [],
                benefits: Array.isArray(jobDetails.benefits) ? jobDetails.benefits : [],
                companySize: job.companySize || null,
                openPositions: job.openPositions || null,

                // 👉 thêm dòng này để lưu logo từ crawlList
                companyLogo: job.logo || null,
            };

            await prisma.job.upsert({
                where: { jobUrl: job.jobUrl },
                update: {
                    ...jobForDb,
                    updatedAt: new Date(),
                },
                create: jobForDb,
            });
            console.log(`✅ Saved job: ${job.title}`);
        } catch (err) {
            console.error(`❌ Error crawling job detail ${job.jobUrl}:`, err.message);
        }
    }

    await prisma.$disconnect();
    console.log('🎉 All jobs saved!');
})();
