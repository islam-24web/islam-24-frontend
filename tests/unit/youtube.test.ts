import { test } from "node:test";
import assert from "node:assert/strict";
import { parseYouTubeInput, youTubeEmbedUrl, youTubeWatchUrl } from "../../lib/media/youtube.ts";

const ID = "Ab3_dE-fGh1"; // syntactically valid, not a real video reference

test("accepts bare IDs and allowlisted URL shapes", () => {
  for (const input of [
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=30s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=xyz`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `  ${ID}  `,
  ]) assert.equal(parseYouTubeInput(input), ID, input);
});

test("rejects other hosts, look-alikes, protocols and markup", () => {
  for (const input of [
    `https://youtube.com.evil.test/watch?v=${ID}`,
    `https://evilyoutube.com/watch?v=${ID}`,
    `https://www.youtube.com.attacker.test/embed/${ID}`,
    `javascript:alert(1)//${ID}`,
    `data:text/html,${ID}`,
    `<iframe src="https://www.youtube.com/embed/${ID}"></iframe>`,
    `https://user:pass@www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com:8443/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID}x`,
    `https://www.youtube.com/watch?v=short`,
    `https://www.youtube.com/playlist?list=${ID}`,
    "",
    null,
    42,
  ]) assert.equal(parseYouTubeInput(input as unknown), null, String(input));
});

test("embed and watch URLs are rebuilt from the validated ID only", () => {
  const embed = new URL(youTubeEmbedUrl(ID, 95.7));
  assert.equal(embed.origin, "https://www.youtube-nocookie.com");
  assert.equal(embed.pathname, `/embed/${ID}`);
  assert.equal(embed.searchParams.get("start"), "95");
  assert.equal(youTubeWatchUrl(ID, 12), `https://www.youtube.com/watch?v=${ID}&t=12s`);
  assert.throws(() => youTubeEmbedUrl("bad id"));
});
