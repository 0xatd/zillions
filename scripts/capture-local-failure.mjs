import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// These tests use isolated contexts, local fixtures and a local relay.
// A shell or lobby failure may have no match to record yet. Never replace
// the original assertion with a secondary error from a closed tab.
export async function captureLocalFailure(browser) {
  const dir = process.env.QA_FAILURES;
  if (!dir) return;
  try {
    await mkdir(dir,{recursive:true});
    const pages = browser.contexts().flatMap(context => context.pages());
    await Promise.allSettled(pages.map(async (page,index) => {
      const base = join(dir,'client-' + index);
      await page.screenshot({path:base + '.png',timeout:5000}).catch(()=>{});
      const recording = await page.evaluate(async () => {
        const app = window.__app;
        if (app?.replay?.replay) return app.replay.replay;
        if (!app?.game?.inputLog) return null;
        return (await import('/src/share-replay.js')).buildShareReplay(app.game);
      });
      if (recording) await writeFile(base + '.json',JSON.stringify(recording));
    }));
  } catch (error) {
    console.warn('Could not capture the failed local run',error.message);
  }
}
