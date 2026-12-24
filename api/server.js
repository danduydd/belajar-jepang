const crypto = require("crypto");

// format: kata:kana
const pecah = t => t.trim().split(/\s+/).map(x => x.split(":"));
const BANK = {
  indonesia: pecah(`kaki:かき susu:すす buku:ぶく nama:なま teman:てまん makan:まかん
    bulan:ぶらん suka:すか kamu:かむ aku:あく kota:こた kita:きた kuda:くだ muda:むだ
    topi:とぴ toko:とこ peta:ぺた lama:らま sama:さま bumi:ぶみ kopi:こぴ api:あぴ
    ibu:いぶ sabun:さぶん taman:たまん mata:また gula:ぐら nasi:なし semangka:せまんか`),
  english: pecah(`pen:ペン game:ゲーム cake:ケーキ milk:ミルク bag:バッグ bus:バス TV:テレビ
    shirt:シャツ radio:ラジオ pizza:ピザ coffee:コーヒー table:テーブル camera:カメラ
    guitar:ギター hotel:ホテル book:ブック hamburger:ハンバーガー ice:アイス`),
};

function acak(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Vercel tidak bisa mengandalkan memori, jadi kunci jawaban dienkripsi ke dalam id
const rahasia = () => crypto.createHash("sha256").update("quest" + process.env.GEMINI_API_KEY).digest();
function kunciPaket(isi) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", rahasia(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(isi)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
}
function bukaPaket(id) {
  try {
    const b = Buffer.from(id, "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", rahasia(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]));
  } catch { return null; }
}

// 5 soal kata -> kana, 5 soal kana -> latin
function buatPaket(bahasa) {
  const soal = acak(BANK[bahasa]).slice(0, 10).map(([kata, kana], i) =>
    i < 5
      ? { no: i + 1, arah: "tulis", tampil: kata, kunci: kana }
      : { no: i + 1, arah: "baca", tampil: kana, kunci: kata });
  const id = kunciPaket({ dibuat: Date.now(), soal });
  return { id, bahasa, soal: soal.map(({ no, arah, tampil }) => ({ no, arah, tampil })) };
}

async function vision(prompt, gambar, tipe) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: tipe || "image/jpeg", data: gambar } }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("Gemini: " + j.error.message);
  const teks = j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  const a = teks.indexOf("{"), b = teks.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("Balasan AI tidak terbaca, coba lagi");
  return JSON.parse(teks.slice(a, b + 1));
}

function kirim(res, kode, obj) {
  res.statusCode = kode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(obj));
}

async function bacaBody(req) {
  let b = req.body;
  if (b === undefined) {
    b = "";
    for await (const c of req) {
      b += c;
      if (b.length > 6e6) throw new Error("Foto kegedean");
    }
  }
  return typeof b === "string" || Buffer.isBuffer(b) ? JSON.parse(b) : b;
}

async function sudahLogin(req) {
  const r = await fetch(process.env.SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: process.env.SUPABASE_KEY, Authorization: req.headers.authorization || "" },
  });
  return r.ok;
}

module.exports = async (req, res) => {
  try {
    const rute = new URL(req.url, "http://x").searchParams.get("rute") || req.url.slice(1);
    if (req.method !== "POST") return kirim(res, 404, { error: "Tidak ada" });
    if (!(await sudahLogin(req))) return kirim(res, 401, { error: "Login dulu" });
    const body = await bacaBody(req);

    if (rute === "quest/baru") {
      if (!BANK[body.bahasa]) throw new Error("Bahasa tidak dikenal");
      return kirim(res, 200, buatPaket(body.bahasa));
    }

    if (rute === "quest/koreksi") {
      const { id, gambar, tipe } = body;
      const paket = bukaPaket(id);
      if (!paket || Date.now() - paket.dibuat > 3 * 60 * 60 * 1000) throw new Error("Paket soal kedaluwarsa, buat soal baru");
      if (!gambar) throw new Error("Foto tidak ada");

      // AI hanya menyalin, penilaian dilakukan di sini
      const hasil = await vision(
`Foto ini lembar jawaban tulisan tangan bernomor 1-10.
Salin persis jawaban siswa (yang setelah tanda =) untuk tiap nomor. Jangan dibetulkan atau ditebak.
Perhatikan beda dakuten dan handakuten. Kalau kosong, isi "".
Balas JSON: {"jawaban": {"1": "...", "2": "...", "10": "..."}}`, gambar, tipe);

      const rapi = s => String(s || "").normalize("NFKC").replace(/\s/g, "").toLowerCase();
      const pernomor = paket.soal.map(s => {
        const jawab = rapi(hasil.jawaban?.[s.no]);
        return { no: s.no, status: !jawab ? "kosong" : jawab === rapi(s.kunci) ? "benar" : "salah" };
      });
      const benar = pernomor.filter(p => p.status === "benar").length;
      const salah = pernomor.filter(p => p.status !== "benar").map(p => p.no);
      return kirim(res, 200, {
        total: 10, benar, pernomor,
        catatan: salah.length ? "Cek lagi nomor " + salah.join(", ") + "." : "Semua benar, mantap!",
        kunci: paket.soal.map(s => ({ no: s.no, arah: s.arah, tampil: s.tampil, jawaban: s.kunci })),
      });
    }

    if (rute === "koreksi") {
      const { huruf, gambar, tipe } = body;
      if (!gambar) throw new Error("Foto tidak ada");
      const hasil = await vision(
`Ini foto latihan menulis huruf Jepang "${huruf}" berulang kali di kertas.
Hitung jumlah huruf yang ditulis dan yang bentuknya benar. Nilai dengan teliti.
Kalau foto tidak jelas atau hurufnya beda, anggap salah. Sebutkan kesalahan yang paling sering.
Balas JSON: {"total": angka, "benar": angka, "catatan": "saran singkat bahasa Indonesia"}`, gambar, tipe);
      return kirim(res, 200, hasil);
    }

    kirim(res, 404, { error: "Tidak ada" });
  } catch (e) {
    kirim(res, 500, { error: e.message });
  }
};
