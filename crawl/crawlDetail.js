const fs = require("fs");
const path = require("path");
const puppeteerExtra = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

// enable stealth plugin
puppeteerExtra.use(StealthPlugin());

async function crawlJobDetail(jobUrl, options = {}) {
    const {
        headless = true,
        saveDebugOnBlock = true,
        timeout = 60000,
    } = options;

    const browser = await puppeteerExtra.launch({
        headless,
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-blink-features=AutomationControlled",
            "--disable-infobars",
        ],
        defaultViewport: { width: 1366, height: 768 },
    });

    const page = await browser.newPage();

    await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );
    await page.setViewport({ width: 1366, height: 768 });

    const waitRandom = async (min = 300, max = 1200) => {
        const ms = Math.floor(Math.random() * (max - min + 1)) + min;
        return page.waitForTimeout(ms);
    };

    try {
        await page.goto(jobUrl, { waitUntil: "networkidle2", timeout });

        await waitRandom(500, 1500);
        await page.evaluate(() => {
            window.scrollBy(0, Math.floor(window.innerHeight * 0.5));
        });
        await waitRandom(300, 1200);
        await page.evaluate(() => {
            window.scrollBy(0, Math.floor(window.innerHeight * 0.5));
        });
        await waitRandom(300, 800);

        const bodyText = await page.evaluate(() => document.body.innerText || "");
        const isCloudflare =
            /verify you are human|checking your browser|cf-chl-ui|cloudflare/i.test(bodyText);

        if (isCloudflare) {
            if (saveDebugOnBlock) {
                const html = await page.content();
                const debugPath = path.join(process.cwd(), "debug_cloudflare.html");
                fs.writeFileSync(debugPath, html, "utf8");
            }

            for (let i = 0; i < 2 && isCloudflare; i++) {
                await page.waitForTimeout(5000);
                await page.reload({ waitUntil: "networkidle2", timeout: 30000 });
                const newBody = await page.evaluate(() => document.body.innerText || "");
                if (!/verify you are human|checking your browser|cf-chl-ui|cloudflare/i.test(newBody)) {
                    break;
                }
            }

            const finalBody = await page.evaluate(() => document.body.innerText || "");
            if (/verify you are human|checking your browser|cf-chl-ui|cloudflare/i.test(finalBody)) {
                await browser.close();
                return {
                    jobDescription: null,
                    requirements: [],
                    benefits: [],
                    blockedByCloudflare: true,
                };
            }
        }

        try {
            await page.waitForFunction(() => {
                return !!(
                    document.querySelector("section.job-content") ||
                    document.querySelector("section.job-details__content") ||
                    document.querySelector("div.imy-5.paragraph")
                );
            }, { timeout: 15000 });
        } catch (_) {
            // bỏ qua, không log gì
        }

        const jobDescription = await page.evaluate(() => {
            const blocks = Array.from(document.querySelectorAll("div, section, article"));
            const descBlock = blocks.find(b =>
                /Job description|Mô tả công việc|Job description/i.test(b.innerText)
            );
            if (descBlock) return descBlock.innerText.trim();
            return null;
        });

        const requirements = await page.evaluate(() => {
            const blocks = Array.from(document.querySelectorAll("div, section, article"));
            const reqBlock = blocks.find(b =>
                /Requirements|Yêu cầu ứng viên|Your skills and experience/i.test(b.innerText)
            );
            if (!reqBlock) return [];
            const lis = Array.from(reqBlock.querySelectorAll("li"));
            if (lis.length) return lis.map(li => li.innerText.trim());
            return reqBlock.innerText.split("\n").map(s => s.trim()).filter(Boolean);
        });

        const benefits = await page.evaluate(() => {
            const blocks = Array.from(document.querySelectorAll("div, section, article"));
            const benBlock = blocks.find(b =>
                /Why you'll love working here|Quyền lợi|Benefits/i.test(b.innerText)
            );
            if (!benBlock) return [];
            const lis = Array.from(benBlock.querySelectorAll("li"));
            if (lis.length) return lis.map(li => li.innerText.trim());
            return benBlock.innerText.split("\n").map(s => s.trim()).filter(Boolean);
        });

        await browser.close();

        return {
            jobDescription,
            requirements,
            benefits,
            blockedByCloudflare: false,
        };
    } catch (err) {
        try {
            const html = await page.content();
            const debugPath = path.join(process.cwd(), `debug_error_${Date.now()}.html`);
            fs.writeFileSync(debugPath, html, "utf8");
        } catch (_) { }
        await browser.close();
        return {
            jobDescription: null,
            requirements: [],
            benefits: [],
            error: err.message || String(err),
        };
    }
}

module.exports = crawlJobDetail;
