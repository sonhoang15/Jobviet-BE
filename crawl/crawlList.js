const puppeteer = require('puppeteer');

const JOB_LIST_URL = 'https://itviec.com/it-jobs/python/ha-noi';

async function crawlJobList() {
  console.log(' Crawling job list...');

  const browser = await puppeteer.launch({ headless: false, slowMo: 50 });
  const page = await browser.newPage();

  await page.goto(JOB_LIST_URL, { waitUntil: 'networkidle2', timeout: 60000 });

  // scroll xuống cuối trang để load hết job
  let prevHeight;
  while (true) {
    const height = await page.evaluate('document.body.scrollHeight');
    if (prevHeight === height) break;
    prevHeight = height;

    await page.evaluate('window.scrollTo(0, document.body.scrollHeight)');
    await new Promise(r => setTimeout(r, 2000));
  }

  // lấy danh sách job
  const jobs = await page.$$eval('div.job-card', cards => {
    return cards.map(card => {
      const titleEl = card.querySelector('h3[data-search--job-selection-target="jobTitle"]');
      const companyEl = card.querySelector('a.text-rich-grey');
      const locationEl = card.querySelector('div[title]');
      const tagsEls = card.querySelectorAll('div[data-controller="responsive-tag-list"] a');
      const logoEl = card.querySelector('img'); // logo công ty

      // tính toán ngày đăng
      const postText = card.querySelector('span.small-text.text-dark-grey')?.innerText || '';
      const match = postText.match(/Posted (\d+) (hours|days|minutes) ago/i);
      let postDate = new Date();
      if (match) {
        const num = parseInt(match[1]);
        const unit = match[2];
        if (unit.startsWith('hour')) postDate.setHours(postDate.getHours() - num);
        else if (unit.startsWith('day')) postDate.setDate(postDate.getDate() - num);
        else if (unit.startsWith('minute')) postDate.setMinutes(postDate.getMinutes() - num);
      }

      let rawUrl = titleEl ? titleEl.getAttribute('data-url') : null;
      let jobUrl = rawUrl
        ? (rawUrl.startsWith('http') ? rawUrl : 'https://itviec.com' + rawUrl)
        : null;

      return {
        title: titleEl ? titleEl.innerText.trim() : null,
        company: companyEl ? companyEl.innerText.trim() : null,
        location: locationEl ? locationEl.innerText.trim() : null,
        jobUrl,
        tags: tagsEls ? Array.from(tagsEls).map(t => t.innerText.trim()) : [],
        postDate: postDate.toISOString(),
        logo: logoEl ? logoEl.src : null // thêm logo vào đây
      };
    });
  });

  await browser.close();
  return jobs;
}

module.exports = crawlJobList;
