// hanya untuk tes di laptop: node --env-file=.env server.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const api = require("./api/server");
const TIPE = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "application/javascript", ".jpg": "image/jpeg" };
const root = path.join(__dirname, "public");

http.createServer((req, res) => {
  if (req.method === "POST") return api(req, res);
  const file = path.join(root, path.normalize(req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0]));
  fs.readFile(file, (err, isi) => {
    if (err || !file.startsWith(root)) { res.statusCode = 404; return res.end("Tidak ada"); }
    res.setHeader("Content-Type", TIPE[path.extname(file)] || "application/octet-stream");
    res.end(isi);
  });
}).listen(3000, "127.0.0.1", () => console.log("KanaQuest jalan di http://localhost:3000"));
