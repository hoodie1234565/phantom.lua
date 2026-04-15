const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcrypt");
const session = require("express-session");

const app = express();
const db = new sqlite3.Database("./database.db");

app.use(express.json());
app.use(express.static("public"));

app.use(session({
  secret: "phantom_v3_super_secret",
  resave: false,
  saveUninitialized: false
}));

// TABLES
db.run(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT,
  password TEXT,
  isAdmin INTEGER DEFAULT 0,
  keyExpires INTEGER DEFAULT 0
)`);

db.run(`CREATE TABLE IF NOT EXISTS keys (
  id INTEGER PRIMARY KEY,
  code TEXT,
  duration INTEGER,
  used INTEGER DEFAULT 0
)`);

// AUTH CHECK
function auth(req, res, next) {
  if (!req.session.user) return res.sendStatus(401);
  next();
}

function admin(req, res, next) {
  if (!req.session.user || req.session.user.isAdmin !== 1)
    return res.sendStatus(403);
  next();
}

// REGISTER
app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);

  db.run("INSERT INTO users (username, password) VALUES (?, ?)",
    [username, hash]);

  res.send("ok");
});

// LOGIN
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  db.get("SELECT * FROM users WHERE username = ?", [username], async (u) => {
    if (!u) return res.send("fail");

    const ok = await bcrypt.compare(password, u.password);
    if (!ok) return res.send("fail");

    req.session.user = u;
    res.send("ok");
  });
});

// LOGOUT
app.post("/logout", (req, res) => {
  req.session.destroy(() => res.send("logged out"));
});

// USER INFO
app.get("/me", auth, (req, res) => {
  res.json(req.session.user);
});

// REDEEM KEY
app.post("/redeem", auth, (req, res) => {
  const { code } = req.body;

  db.get("SELECT * FROM keys WHERE code=? AND used=0", [code], (k) => {
    if (!k) return res.send("invalid");

    const expire = Date.now() + k.duration * 86400000;

    db.run("UPDATE users SET keyExpires=? WHERE id=?",
      [expire, req.session.user.id]);

    db.run("UPDATE keys SET used=1 WHERE id=?", [k.id]);

    res.send("activated");
  });
});

// ADMIN CREATE KEY
app.post("/admin/add-key", admin, (req, res) => {
  const { code, duration } = req.body;

  db.run("INSERT INTO keys (code, duration) VALUES (?, ?)",
    [code, duration]);

  res.send("key added");
});

app.listen(3000, () => console.log("PHANTOM LIVE http://localhost:3000"));