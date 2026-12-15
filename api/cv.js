// Vercel serverless function: POST /api/cv
// The CV gate. Checks the form details, logs the request, then streams the CV PDF.
// The PDF is not in this repo or in /assets: it lives in a private Vercel Blob store
// (pathname below), which only this function can read, using BLOB_READ_WRITE_TOKEN.

const { get, put } = require("@vercel/blob");

const CV_PATHNAME = "cv/Marija-Riba-CV.pdf";
const MIN_FILL_MS = 1500; // humans take longer than this to fill in the form
const MAX_PER_HOUR = 10; // per visitor address, best effort (resets when the function restarts)

const hits = new Map();

function tooMany(ip) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + 3600 * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_HOUR;
}

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

function fail(res, status, message) {
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json({ error: message });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return fail(res, 405, "Method not allowed");
  }

  // Same-site requests only: if the browser sends an Origin, it must be this site.
  const origin = req.headers.origin;
  if (origin) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch (e) { /* ignore */ }
    if (originHost !== req.headers.host) return fail(res, 403, "Not allowed");
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = clean(body.name, 100);
  const email = clean(body.email, 254).toLowerCase();
  const company = clean(body.company, 120);

  if (body.website) return fail(res, 400, "Something went wrong. Please give it another go."); // honeypot
  if (Number(body.elapsed) < MIN_FILL_MS) return fail(res, 400, "That was a little quick! Please give it another go.");
  if (!name) return fail(res, 400, "Could you please add your name?");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 400, "That email address doesn't look quite right. Could you please check it?");
  if (body.consent !== true) return fail(res, 400, "Could you please tick the box to confirm you're happy for me to keep your details?");

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return fail(res, 429, "That's a lot of requests from one place. Please try again a little later.");

  try {
    const file = await get(CV_PATHNAME, { access: "private" });
    if (!file || file.statusCode !== 200) return fail(res, 503, "My CV isn't available at the moment. Please get in touch and I'll send it over personally.");

    // Log the request (name, email, company, when consent was given). No IP address is stored.
    try {
      const stamp = new Date().toISOString();
      await put(
        `leads/${stamp}.json`,
        JSON.stringify({ name, email, company, consentAt: stamp, source: "mvriba.com/experience" }),
        { access: "private", contentType: "application/json", addRandomSuffix: true }
      );
    } catch (logError) {
      console.error("Could not log CV request", logError && logError.message);
    }

    const pdf = Buffer.from(await new Response(file.stream).arrayBuffer());
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="Marija-Riba-CV.pdf"');
    res.setHeader("Content-Length", String(pdf.length));
    res.setHeader("Cache-Control", "no-store");
    res.status(200).send(pdf);
  } catch (error) {
    console.error("CV download failed", error && error.message);
    fail(res, 500, "Something went wrong on my side. Please try again, or get in touch and I'll send it to you.");
  }
};
