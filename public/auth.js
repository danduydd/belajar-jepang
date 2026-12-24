const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const fetchAsli = window.fetch.bind(window);
const simpanAsli = localStorage.setItem.bind(localStorage);
const disinkron = k => k.startsWith("kq_done_") || k === "kq_streak" || k === "kq_hari";
const kunciku = () => Object.keys(localStorage).filter(disinkron);
let user = null, timer = null;

// ---------- layar login ----------
const layar = document.createElement("div");
layar.style.cssText = "position:fixed;inset:0;z-index:99;background:var(--bg);display:grid;place-content:center;gap:10px;padding:24px";
layar.innerHTML = `<h1>KanaQuest</h1>
  <input id="email" type="email" placeholder="Email" style="padding:10px;font-size:1rem">
  <input id="sandi" type="password" placeholder="Password" style="padding:10px;font-size:1rem">
  <button class="btn utama" id="btnMasuk">Masuk</button><p id="pesanMasuk"></p>`;
document.body.appendChild(layar);
document.getElementById("btnMasuk").onclick = async () => {
  const pesan = document.getElementById("pesanMasuk");
  pesan.textContent = "Masuk...";
  const { error } = await sb.auth.signInWithPassword({ email: email.value, password: sandi.value });
  pesan.textContent = error ? error.message : "";
};

const keluar = document.createElement("button");
keluar.className = "btn sekunder";
keluar.textContent = "Keluar";
keluar.onclick = async () => {
  await unggah();
  await sb.auth.signOut();
  kunciku().forEach(k => localStorage.removeItem(k));
  location.reload();
};
document.querySelector(".top-aksi").appendChild(keluar);

// ---------- sinkron progres ----------
async function unggah() {
  if (!user) return;
  const data = Object.fromEntries(kunciku().map(k => [k, localStorage.getItem(k)]));
  const { error } = await sb.from("progres").upsert({ user_id: user.id, data, diubah: new Date().toISOString() });
  if (error) console.error("Gagal simpan progres:", error.message);
}

async function muat() {
  const { data, error } = await sb.from("progres").select("data").maybeSingle();
  if (error) { alert("Gagal ambil progres: " + error.message); return; }
  const awan = data?.data || {};
  for (const [k, v] of Object.entries(awan)) {
    if (!k.startsWith("kq_done_")) continue;
    const gabung = new Set([...JSON.parse(localStorage.getItem(k) || "[]"), ...JSON.parse(v)]);
    simpanAsli(k, JSON.stringify([...gabung]));
  }
  if (awan.kq_hari) {
    simpanAsli("kq_hari", awan.kq_hari);
    simpanAsli("kq_streak", awan.kq_streak);
  }
  cekStreak(); tampilStreak(); render();
  localStorage.setItem = (k, v) => {
    simpanAsli(k, v);
    if (disinkron(k)) { clearTimeout(timer); timer = setTimeout(unggah, 1500); }
  };
  await unggah();
}

sb.auth.onAuthStateChange((_, sesi) => {
  layar.hidden = !!sesi;
  layar.style.display = sesi ? "none" : "grid";
  if (sesi && !user) { user = sesi.user; setTimeout(muat, 0); }
});

// ---------- kecilkan foto + kirim token ke API ----------
async function kecilkan(b64, tipe) {
  try {
    const blob = await (await fetchAsli(`data:${tipe};base64,${b64}`)).blob();
    const img = await createImageBitmap(blob);
    const skala = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * skala; c.height = img.height * skala;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return { gambar: c.toDataURL("image/jpeg", 0.85).split(",")[1], tipe: "image/jpeg" };
  } catch { return { gambar: b64, tipe }; }
}

window.fetch = async (url, opsi = {}) => {
  if (!["/koreksi", "/quest/baru", "/quest/koreksi"].includes(url)) return fetchAsli(url, opsi);
  const { data } = await sb.auth.getSession();
  let body = JSON.parse(opsi.body);
  if (body.gambar) Object.assign(body, await kecilkan(body.gambar, body.tipe));
  return fetchAsli(url, { ...opsi, body: JSON.stringify(body),
    headers: { Authorization: "Bearer " + data.session?.access_token } });
};
