import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Pages fetch the API from the browser, so no incremental cache (R2) is needed.
export default defineCloudflareConfig();
