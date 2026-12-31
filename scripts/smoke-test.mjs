// scripts/smoke-test.mjs

/**
 * 8bloggen - Production Readiness Smoke Test Tool (Phase 10 Part 56)
 * 
 * Executes non-destructive HTTP smoke tests against public and health endpoints.
 * 
 * Usage:
 *   node scripts/smoke-test.mjs
 *   BASE_URL=https://8history.com node scripts/smoke-test.mjs
 */

const BASE_URL = (process.env.BASE_URL || "http://localhost:5000").replace(/\/+$/, "");

const CHECKS = [
  { path: "/api/health", expectedStatus: [200], name: "Liveness Probe" },
  { path: "/api/ready", expectedStatus: [200], name: "Readiness Probe (DB Check)" },
  { path: "/api/public/categories", expectedStatus: [200], name: "Public Controlled Categories" },
  { path: "/api/public/articles?pageSize=5", expectedStatus: [200], name: "Public Articles Listing" },
  { path: "/api/plans", expectedStatus: [200], name: "Public Subscription Plans" },
  { path: "/robots.txt", expectedStatus: [200], type: "text/plain", name: "Robots Crawler Policy" },
  { path: "/sitemap.xml", expectedStatus: [200], type: "application/xml", name: "Sitemap XML Endpoint" },
  { path: "/ads.txt", expectedStatus: [200], type: "text/plain", name: "Ad publisher record" }
];

async function runSmokeTests() {
  console.log("==================================================");
  console.log("8bloggen Smoke Test Suite (Phase 10)");
  console.log(`Target Base URL: ${BASE_URL}`);
  console.log("==================================================");

  let passed = 0;
  let failed = 0;

  for (const check of CHECKS) {
    const url = `${BASE_URL}${check.path}`;
    const start = Date.now();
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "8bloggen-SmokeTester/1.0" },
        signal: AbortSignal.timeout(5000)
      });
      const duration = Date.now() - start;
      const statusOk = check.expectedStatus.includes(response.status);

      const type = response.headers.get("content-type")?.split(";")[0];
      if (statusOk && type === (check.type || "application/json")) {
        console.log(`[PASS] ${check.name.padEnd(32)} -> HTTP ${response.status} (${duration}ms)`);
        passed++;
      } else {
        console.error(`[FAIL] ${check.name.padEnd(32)} -> HTTP ${response.status} ${type} (${duration}ms)`);
        failed++;
      }
    } catch (err) {
      const duration = Date.now() - start;
      console.error(`[FAIL] ${check.name.padEnd(32)} -> Error: ${err.message} (${duration}ms)`);
      failed++;
    }
  }

  console.log("==================================================");
  console.log(`Summary: ${passed} passed, ${failed} failed`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runSmokeTests();
