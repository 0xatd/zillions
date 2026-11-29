import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { shellMarkup } from '../src/shell-markup.js';
const browser = await chromium.launch();
try {
  for (const width of [390, 900, 1440]) {
    const page = await browser.newPage({viewport:{width,height:800}});
    await page.setContent(shellMarkup());
    for (const path of ['style.css','shell.css']) await page.addStyleTag({path});
    const result = await page.evaluate(() => {
      const screen = document.querySelector('#screen-setup');
      screen.classList.remove('hidden'); screen.style.display='grid';
      const scroll = screen.querySelector('.setup-scroll'), start=screen.querySelector('#s-start');
      const filler=document.createElement('div'); filler.style.height='2000px'; scroll.prepend(filler);
      scroll.scrollTop=scroll.scrollHeight;
      return scroll.scrollTop>0 && !scroll.contains(start) && start.getBoundingClientRect().top>=scroll.getBoundingClientRect().bottom-1;
    });
    assert.ok(result, 'setup options scroll without covering Start at '+width);
    await page.close();
  }
} finally { await browser.close(); }
