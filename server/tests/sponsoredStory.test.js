const test = require("node:test");
const assert = require("node:assert/strict");
const Campaign = require("../models/AdCampaign");
const selection = require("../modules/advertising/adSelection.service");
const ads = require("../modules/advertising/advertising.service");
const Blog = require("../models/Blog");
const Advertiser = require("../models/Advertiser");
const Creative = require("../models/AdCreative");
const { validateCreativePayload } = require("../modules/advertising/advertising.validator");
const { Types } = require("mongoose");

test("sponsored post uses the published blog destination and rejects missing stories", async t => {
  const blogId = new Types.ObjectId();
  t.mock.method(Advertiser, "findById", async () => ({}));
  t.mock.method(Creative.prototype, "save", async () => {});
  let story = { _id: blogId, title: "Morning light" };
  t.mock.method(Blog, "findById", () => ({ select: async () => story }));
  const input = { advertiserId: new Types.ObjectId(), blogId, destinationUrl: "https://example.org" };
  const creative = await ads.createCreative(input);
  assert.equal(creative.headline, story.title);
  assert.equal(creative.destinationUrl, "/blogs/" + blogId);
  assert.throws(() => validateCreativePayload({ headline: story.title, blogId, destinationUrl: "/blogs/" + new Types.ObjectId() }));
  assert.throws(() => validateCreativePayload({ headline: story.title, destinationUrl: "/blogs/" + blogId }));
  story = null;
  await assert.rejects(ads.createCreative(input), /no longer available/);
});

test("sidebar shows the cover, skips deleted stories and preserves regular ads", async t => {
  const placement = "HOME_AFTER_FEATURED";
  const creative = { _id: "ad", status: "ACTIVE", blogId: { image: "cover.jpg" } };
  const campaign = { placements: [placement], advertiserId: { status: "ACTIVE" }, creativeIds: [creative] };
  t.mock.method(Campaign, "find", () => ({
    populate() { return this; },
    sort: async () => [campaign]
  }));
  const select = async () => (await selection.selectAd({ placement })).ad;
  assert.equal((await select()).media.url, "/uploads/cover.jpg");
  creative.blogId = null;
  assert.equal(await select(), null);
  delete creative.blogId;
  assert.equal((await select()).creativeId, "ad");
});
