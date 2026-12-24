const HIRA_TEXT = `
あ:a い:i う:u え:e お:o
か:ka き:ki く:ku け:ke こ:ko
さ:sa し:shi す:su せ:se そ:so
た:ta ち:chi つ:tsu て:te と:to
な:na に:ni ぬ:nu ね:ne の:no
は:ha ひ:hi ふ:fu へ:he ほ:ho
ま:ma み:mi む:mu め:me も:mo
や:ya ゆ:yu よ:yo
ら:ra り:ri る:ru れ:re ろ:ro
わ:wa を:wo ん:n
`;

const HIRA_DAKUTEN = `
が:ga ぎ:gi ぐ:gu げ:ge ご:go
ざ:za じ:ji ず:zu ぜ:ze ぞ:zo
だ:da ぢ:di づ:du で:de ど:do
ば:ba び:bi ぶ:bu べ:be ぼ:bo
ぱ:pa ぴ:pi ぷ:pu ぺ:pe ぽ:po
`;

const HIRA_YOON = `
きゃ:kya きゅ:kyu きょ:kyo しゃ:sha しゅ:shu しょ:sho
ちゃ:cha ちゅ:chu ちょ:cho にゃ:nya にゅ:nyu にょ:nyo
ひゃ:hya ひゅ:hyu ひょ:hyo みゃ:mya みゅ:myu みょ:myo
りゃ:rya りゅ:ryu りょ:ryo ぎゃ:gya ぎゅ:gyu ぎょ:gyo
じゃ:ja じゅ:ju じょ:jo びゃ:bya びゅ:byu びょ:byo
ぴゃ:pya ぴゅ:pyu ぴょ:pyo
`;

// ---------- KANJI DASAR: dikelompokkan per tema ----------
const KANJI_TEXT = `
一:ichi:satu 二:ni:dua 三:san:tiga 四:yon:empat 五:go:lima
六:roku:enam 七:nana:tujuh 八:hachi:delapan 九:kyuu:sembilan 十:juu:sepuluh
百:hyaku:ratus 千:sen:ribu 万:man:sepuluh_ribu 円:en:yen
日:hi:hari 月:tsuki:bulan 火:hi:api 水:mizu:air 木:ki:pohon
金:kane:uang 土:tsuchi:tanah 山:yama:gunung 川:kawa:sungai 天:ten:langit
気:ki:energi 雨:ame:hujan 花:hana:bunga 空:sora:angkasa 電:den:listrik
人:hito:orang 男:otoko:laki-laki 女:onna:perempuan 子:ko:anak
父:chichi:ayah 母:haha:ibu 友:tomo:teman 名:na:nama 先:saki:dulu 生:sei:hidup
学:gaku:belajar 校:kou:sekolah 本:hon:buku 語:go:bahasa 文:bun:kalimat
上:ue:atas 下:shita:bawah 中:naka:dalam 外:soto:luar 左:hidari:kiri
右:migi:kanan 前:mae:depan 後:ato:belakang 北:kita:utara 南:minami:selatan
東:higashi:timur 西:nishi:barat 時:ji:jam 分:fun:menit 半:han:setengah
間:aida:antara 今:ima:sekarang 午:go:siang 毎:mai:setiap 週:shuu:minggu
何:nani:apa 大:ookii:besar 小:chiisai:kecil 高:takai:tinggi 長:nagai:panjang
白:shiro:putih 新:atarashii:baru 行:iku:pergi 来:kuru:datang 食:taberu:makan
見:miru:lihat 聞:kiku:dengar 読:yomu:baca 書:kaku:tulis 話:hanasu:bicara
`;

// pecah teks "あ:a い:i ..." menjadi [["あ","a"], ...]
const pecah = teks => teks.trim().split(/\s+/).map(x => x.split(":"));

// huruf hiragana → katakana (geser kode unicode +96)
const keKatakana = s => [...s].map(c => String.fromCharCode(c.charCodeAt(0) + 96)).join("");

// daftar part hiragana: {label, sub, teks}
const hiraPartsDef = [
  { label: "a",  sub: "a i u e o",              teks: HIRA_TEXT.split("\n")[1] },
  { label: "ka", sub: "ka ki ku ke ko",         teks: HIRA_TEXT.split("\n")[2] },
  { label: "sa", sub: "sa shi su se so",        teks: HIRA_TEXT.split("\n")[3] },
  { label: "ta", sub: "ta chi tsu te to",       teks: HIRA_TEXT.split("\n")[4] },
  { label: "na", sub: "na ni nu ne no",         teks: HIRA_TEXT.split("\n")[5] },
  { label: "ha", sub: "ha hi fu he ho",         teks: HIRA_TEXT.split("\n")[6] },
  { label: "ma", sub: "ma mi mu me mo",         teks: HIRA_TEXT.split("\n")[7] },
  { label: "ya", sub: "ya yu yo",               teks: HIRA_TEXT.split("\n")[8] },
  { label: "ra", sub: "ra ri ru re ro",         teks: HIRA_TEXT.split("\n")[9] },
  { label: "wa", sub: "wa wo n",                teks: HIRA_TEXT.split("\n")[10] },
  { label: "ga", sub: "ga gi gu ge go",         teks: HIRA_DAKUTEN.split("\n")[1] },
  { label: "za", sub: "za ji zu ze zo",         teks: HIRA_DAKUTEN.split("\n")[2] },
  { label: "da", sub: "da di du de do",         teks: HIRA_DAKUTEN.split("\n")[3] },
  { label: "ba", sub: "ba bi bu be bo",         teks: HIRA_DAKUTEN.split("\n")[4] },
  { label: "pa", sub: "pa pi pu pe po",         teks: HIRA_DAKUTEN.split("\n")[5] },
  { label: "yōon", sub: "kya … pyo (kombinasi)", teks: HIRA_YOON },
];

// bangun part hiragana & katakana sekaligus
const buatKana = (dari, ke) => hiraPartsDef.map((p, idx) => ({
  nomor: idx + 1,
  label: p.label,
  sub: p.sub,
  items: pecah(p.teks).map(([h, r]) => [dari === "katakana" ? keKatakana(h) : h, r]),
}));

const kanjiPartsDef = [
  { label: "Angka",        sub: "一 ~ 円",        teks: `一:ichi:satu 二:ni:dua 三:san:tiga 四:yon:empat 五:go:lima 六:roku:enam 七:nana:tujuh 八:hachi:delapan 九:kyuu:sembilan 十:juu:sepuluh 百:hyaku:ratus 千:sen:ribu 万:man:sepuluh_ribu 円:en:yen` },
  { label: "Kalender & Alam", sub: "日 月 山 川…", teks: `日:hi:hari 月:tsuki:bulan 火:hi:api 水:mizu:air 木:ki:pohon 金:kane:uang 土:tsuchi:tanah 山:yama:gunung 川:kawa:sungai 天:ten:langit 気:ki:energi 雨:ame:hujan 花:hana:bunga 空:sora:angkasa 電:den:listrik` },
  { label: "Orang & Keluarga", sub: "人 男 女 子…", teks: `人:hito:orang 男:otoko:laki-laki 女:onna:perempuan 子:ko:anak 父:chichi:ayah 母:haha:ibu 友:tomo:teman 名:na:nama 先:saki:dulu 生:sei:hidup` },
  { label: "Sekolah & Bahasa", sub: "学 校 本…",  teks: `学:gaku:belajar 校:kou:sekolah 本:hon:buku 語:go:bahasa 文:bun:kalimat` },
  { label: "Arah & Posisi",  sub: "上 下 左 右…",  teks: `上:ue:atas 下:shita:bawah 中:naka:dalam 外:soto:luar 左:hidari:kiri 右:migi:kanan 前:mae:depan 後:ato:belakang` },
  { label: "Mata Angin",     sub: "北 南 東 西",   teks: `北:kita:utara 南:minami:selatan 東:higashi:timur 西:nishi:barat` },
  { label: "Waktu",          sub: "年 時 分…",     teks: `年:nen:tahun 時:ji:jam 分:fun:menit 半:han:setengah 間:aida:antara 今:ima:sekarang 午:go:siang 毎:mai:setiap 週:shuu:minggu 何:nani:apa` },
  { label: "Sifat",          sub: "大 小 高…",     teks: `大:ookii:besar 小:chiisai:kecil 高:takai:tinggi 長:nagai:panjang 白:shiro:putih 新:atarashii:baru` },
  { label: "Gerakan",        sub: "行 来 食…",     teks: `行:iku:pergi 来:kuru:datang 食:taberu:makan 見:miru:lihat 聞:kiku:dengar 読:yomu:baca 書:kaku:tulis 話:hanasu:bicara` },
];

const kanjiParts = kanjiPartsDef.map((p, idx) => ({
  nomor: idx + 1, label: p.label, sub: p.sub, items: pecah(p.teks),
}));

// ---------- STEP utama yang dipakai index.html ----------
const STEPS = {
  hiragana: {
    id: "hiragana",
    nama: "Hiragana",
    kana: "ひらがな",
    tagline: "Huruf lembut untuk kata asli bahasa Jepang",
    warna: "pink",
    contoh: "あ",
    parts: buatKana("hiragana"),
  },
  katakana: {
    id: "katakana",
    nama: "Katakana",
    kana: "カタカナ",
    tagline: "Huruf sudut untuk kata serapan asing",
    warna: "biru",
    contoh: "ア",
    parts: buatKana("katakana"),
  },
  kanji: {
    id: "kanji",
    nama: "Kanji Dasar",
    kana: "漢字",
    tagline: "80 kanji dasar + artinya dalam bahasa Indonesia",
    warna: "emas",
    contoh: "漢",
    parts: kanjiParts,
  },
};

// kompatibilitas dengan kode lama: semua[step] = daftar semua item
const semua = {};
for (const s of Object.values(STEPS)) {
  semua[s.id] = s.parts.flatMap(p => p.items);
}