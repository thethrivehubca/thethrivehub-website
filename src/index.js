// Nhận 4 form của website trên Cloudflare. Mọi trang khác là file tĩnh, không chạy qua đây.
// Form gửi POST tới /cam-on.html hoặc /en/cam-on.html, cùng địa chỉ như khi chạy trên Netlify.

const FORMS = {
  "dang-ky-tu-van": "Đăng ký tư vấn",
  "dang-ky-khoa-hoc": "Đăng ký khoá học",
  "dat-sach": "Đặt sách",
  "lien-he-doanh-nghiep": "Liên hệ doanh nghiệp",
};

const LABELS = {
  "khoa-hoc": "Khoá học",
  "ho-ten": "Họ và tên",
  "dien-thoai": "Điện thoại / Zalo",
  email: "Email",
  "noi-lam-viec": "Nơi làm việc / Trường học",
  "vi-tri": "Vị trí / Ngành học",
  "mong-muon": "Mong muốn khi tham gia",
  "quan-tam": "Quan tâm đến",
  "loi-nhan": "Lời nhắn",
  "sl-cam-nang": "Số lượng Cẩm nang thực chiến",
  "sl-leadership": "Số lượng Leadership in Commercial Transformation",
  "nhan-file-ban-dich-tieng-viet": "Nhận file bản dịch tiếng Việt",
  "tam-tinh": "Tạm tính",
  "dia-chi": "Địa chỉ nhận sách",
  "ghi-chu": "Ghi chú",
  "cong-ty": "Công ty",
  "nguoi-lien-he": "Người liên hệ",
  "chuc-vu": "Chức vụ",
  "quy-mo": "Quy mô đội ngũ",
  "thoi-gian": "Thời gian dự kiến",
  "giai-phap": "Giải pháp quan tâm",
  "nhu-cau": "Mô tả nhu cầu",
};

const MAX_BODY = 32 * 1024;
const MAX_FIELD = 5000;

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return env.ASSETS.fetch(request);
    const lang = new URL(request.url).pathname.startsWith("/en/") ? "en" : "vi";
    try {
      return await handleForm(request, env, lang);
    } catch (error) {
      console.error(JSON.stringify({ event: "form_failed", error: String(error) }));
      return errorPage(lang, 500);
    }
  },
};

async function handleForm(request, env, lang) {
  const length = Number(request.headers.get("content-length"));
  if (!length || length > MAX_BODY) return errorPage(lang, 413);

  const body = await request.formData();
  const form = String(body.get("form-name") || "");
  if (!Object.hasOwn(FORMS, form)) return errorPage(lang, 400);

  const thanks = Response.redirect(new URL(lang === "en" ? "/en/cam-on" : "/cam-on", request.url).href, 303);
  // Ô bẫy: người thật không thấy ô này, chỉ máy gửi spam mới điền.
  if (body.get("website")) return thanks;

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await passedTurnstile(body.get("cf-turnstile-response"), ip, env))) return errorPage(lang, 403);

  // Chỉ giữ các ô có trong form của website.
  const data = {};
  for (const key of Object.keys(LABELS)) {
    const value = body.getAll(key).map((v) => String(v).trim()).filter(Boolean).join(", ").slice(0, MAX_FIELD);
    if (value) data[key] = value;
  }
  const name = data["ho-ten"] || data["nguoi-lien-he"] || "";
  const phone = data["dien-thoai"] || "";
  if (!name || !phone) return errorPage(lang, 400);

  const id = crypto.randomUUID();
  const [saved, emailed] = await Promise.all([
    attempt("save", () =>
      env.DB.prepare("INSERT INTO submissions (id, created_at, form, lang, name, phone, email, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, new Date().toISOString(), form, lang, name, phone, data.email || null, JSON.stringify(data))
        .run()),
    attempt("email", () => sendEmail(env, form, lang, name, data)),
  ]);
  if (saved && emailed) {
    await attempt("mark_emailed", () => env.DB.prepare("UPDATE submissions SET emailed = 1 WHERE id = ?").bind(id).run());
  }
  // Còn một nơi nhận được thì đăng ký chưa mất.
  return saved || emailed ? thanks : errorPage(lang, 500);
}

async function attempt(step, run) {
  try {
    await run();
    return true;
  } catch (error) {
    console.error(JSON.stringify({ event: "form_step_failed", step, error: String(error) }));
    return false;
  }
}

async function passedTurnstile(token, ip, env) {
  if (!token) return false;
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: String(token), remoteip: ip }),
  });
  return (await response.json()).success === true;
}

async function sendEmail(env, form, lang, name, data) {
  const rows = Object.entries(data).map(([key, value]) => [LABELS[key], value]);
  rows.push(["Trang", lang === "en" ? "Tiếng Anh" : "Tiếng Việt"]);
  const message = {
    from: { email: env.MAIL_FROM, name: "Website The Thrive Hub" },
    subject: `[Website] ${FORMS[form]}: ${name.replace(/\s+/g, " ").slice(0, 80)}`,
    text: rows.map(([label, value]) => `${label}: ${value}`).join("\n"),
    html: `<h2>${FORMS[form]}</h2><table cellpadding="6">${rows
      .map(([label, value]) => `<tr><td valign="top"><b>${label}</b></td><td>${escapeHtml(value).replace(/\n/g, "<br>")}</td></tr>`)
      .join("")}</table>`,
  };
  if (/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(data.email || "")) message.replyTo = data.email;
  try {
    return await env.EMAIL.send({ ...message, to: env.MAIL_TO });
  } catch (error) {
    // info@ không nhận được (ví dụ chưa xác minh trên Cloudflare) thì gửi về hộp thư dự phòng.
    console.error(JSON.stringify({ step: "email_primary", error: String(error) }));
    return env.EMAIL.send({ ...message, to: env.MAIL_FALLBACK });
  }
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function errorPage(lang, status) {
  const t = lang === "en"
    ? { title: "Your form was not sent", text: "Please go back and try again, or contact us directly:", back: "Go back" }
    : { title: "Thông tin chưa gửi được", text: "Bạn vui lòng quay lại và gửi lại, hoặc liên hệ trực tiếp:", back: "Quay lại" };
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${t.title} – The Thrive Hub</title><link rel="stylesheet" href="/assets/site.css"></head><body><main class="band dark" style="min-height:100vh;display:grid;place-items:center;text-align:center"><div class="wrap"><h1>${t.title}</h1><p>${t.text}</p><p><b>Hotline 0394 306 014 · Zalo/WhatsApp +84 909 301 285 · info@thethrivehubca.com</b></p><p><a class="btn gold" href="javascript:history.back()">${t.back}</a></p></div></main></body></html>`;
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
