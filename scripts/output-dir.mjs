// Where the build leaves the files Cloudflare serves: every prerendered page, asset and
// header rule. The Worker's own code sits beside it, in ../bundle. The path is set by
// Cloudflare's Build Output format, which is what `cf deploy --prebuilt` uploads.
export const OUTPUT_DIR = '.cloudflare/output/v1/workers/default/assets'
