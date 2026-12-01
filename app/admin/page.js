"use client";

import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import PositionPicker from "@/components/PositionPicker";
import ResultView from "@/components/ResultView";
import { MAX_KEYS_PER_DAY } from "@/lib/constants";

const STATUS_LABELS = {
  unused: "Chưa dùng",
  active: "Đang dùng",
  confirmed: "Đã confirm",
  expired: "Hết hạn",
  cancelled: "Đã hủy",
};

const EMPTY_FORM = { name: "", pot: 3, positions: [], note: "", avatar: "" };

// Calendar day in Vietnam time (UTC+7), same rule as the key limit on the server
const vnDay = (ms) => new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
const potOptions = (current) => (current === 6 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5]);

// Inline SVG icons (no extra library needed)
const ICONS = {
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3" /></>,
  pot: <><path d="M12 2l9 5-9 5-9-5z" /><path d="M3 12l9 5 9-5" /><path d="M3 17l9 5 9-5" /></>,
  users: <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-7 7-7s7 3 7 7" /><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5.5-4-6.5" /></>,
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
  trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
};

function Icon({ name, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

export default function AdminPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authHeader, setAuthHeader] = useState("");
  const [tab, setTab] = useState("keys");
  const [error, setError] = useState("");

  const [keys, setKeys] = useState([]);
  const [players, setPlayers] = useState([]);
  const [viewingCode, setViewingCode] = useState(null);

  // editing: null (closed) | "new" | player id
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  async function api(url, method = "GET", body, header = authHeader) {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Authorization: header },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Có lỗi xảy ra");
    else setError("");
    return { ok: response.ok, data };
  }

  async function login() {
    const header = "Basic " + btoa(`${username}:${password}`);
    const { ok } = await api("/api/admin/players", "GET", null, header);
    if (!ok) return;
    setAuthHeader(header);
    loadAll(header);
  }

  async function loadAll(header = authHeader) {
    const keysResult = await api("/api/admin/keys", "GET", null, header);
    const playersResult = await api("/api/admin/players", "GET", null, header);
    if (keysResult.ok) setKeys(keysResult.data.keys);
    if (playersResult.ok) {
      setPlayers([...playersResult.data.players].sort((a, b) => a.name.localeCompare(b.name, "vi")));
    }
  }

  async function createKey() {
    await api("/api/admin/keys", "POST");
    loadAll();
  }

  async function cancelKey(code) {
    if (!window.confirm(`Hủy key ${code}?`)) return;
    await api("/api/admin/keys", "DELETE", { code });
    loadAll();
  }

  async function changePot(player, pot) {
    await api("/api/admin/players", "PUT", { ...player, pot });
    loadAll();
  }

  function startEdit(player) {
    setEditing(player.id);
    setForm({
      name: player.name,
      pot: player.pot,
      positions: player.positions || [],
      note: player.note || "",
      avatar: player.avatar || "",
    });
  }

  function startNew() {
    setEditing("new");
    setForm(EMPTY_FORM);
  }

  function closeForm() {
    setEditing(null);
    setForm(EMPTY_FORM);
  }

  async function saveMember() {
    if (!form.name.trim()) return;
    const payload = { ...form, name: form.name.trim(), note: form.note.trim(), avatar: form.avatar.trim() };
    const { ok } =
      editing === "new"
        ? await api("/api/admin/players", "POST", payload)
        : await api("/api/admin/players", "PUT", { ...payload, id: editing });
    if (!ok) return;
    closeForm();
    loadAll();
  }

  async function deleteMember(id) {
    if (!window.confirm("Xóa member này?")) return;
    await api("/api/admin/players", "DELETE", { id });
    loadAll();
  }

  // Not logged in
  if (!authHeader) {
    return (
      <div className="container">
        <h2 className="page-title">Đăng nhập quản trị</h2>
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            login();
          }}
        >
          <label className="f" htmlFor="admin-user">Tên đăng nhập</label>
          <input
            id="admin-user"
            type="text"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <label className="f" htmlFor="admin-pass">Mật khẩu</label>
          <input
            id="admin-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <div className="err">{error}</div>}
          <div className="row gap-top">
            <Link className="btn" href="/">Về trang chủ</Link>
            <button type="submit" className="primary grow">Đăng nhập</button>
          </div>
        </form>
      </div>
    );
  }

  const today = vnDay(Date.now());
  const keysToday = keys.filter((k) => vnDay(k.createdAt) === today).length;
  const potGroups = players.some((p) => p.pot === 6) ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  return (
    <div className="container">
      <h2>Quản trị</h2>
      {error && <div className="err">{error}</div>}

      {tab === "keys" && (
        <>
          <div className="card">
            <div className="row between">
              <span>Hôm nay: <b>{keysToday}/{MAX_KEYS_PER_DAY}</b> key</span>
              <button className="primary" disabled={keysToday >= MAX_KEYS_PER_DAY} onClick={createKey}>
                Tạo key
              </button>
            </div>
            <p className="muted">
              Key có hiệu lực 2 tiếng từ lúc tạo. Key bị hủy hoặc hết hạn vẫn tính vào hạn mức trong ngày.
            </p>
          </div>

          {keys.map((k) => (
            <div className="card" key={k.code}>
              <div className="row between">
                <b style={{ fontSize: 17 }}>{k.code}</b>
                <span className={`st ${k.status}`}>{STATUS_LABELS[k.status]}</span>
              </div>
              <div className="muted">Tạo lúc {new Date(k.createdAt).toLocaleString("vi-VN")}</div>
              <div className="row gap-top">
                {k.status === "confirmed" && (
                  <button className="small" onClick={() => setViewingCode(viewingCode === k.code ? null : k.code)}>
                    {viewingCode === k.code ? "Ẩn đội hình" : "Xem đội hình"}
                  </button>
                )}
                {(k.status === "unused" || k.status === "active") && (
                  <button className="small danger" onClick={() => cancelKey(k.code)}>Hủy key</button>
                )}
              </div>
              {viewingCode === k.code && k.result && <ResultView result={k.result} />}
            </div>
          ))}
        </>
      )}

      {tab === "pots" &&
        potGroups.map((pot) => {
          const group = players.filter((p) => p.pot === pot);
          return (
            <div className="card" key={pot}>
              <h3>Pot {pot}</h3>
              {group.length === 0 && <span className="muted">Trống</span>}
              {group.map((p) => (
                <div className="li" key={p.id}>
                  <Avatar src={p.avatar} />
                  <span className="n">{p.name}</span>
                  <select
                    style={{ width: 96 }}
                    value={p.pot}
                    aria-label={`Chuyển pot cho ${p.name}`}
                    onChange={(e) => changePot(p, Number(e.target.value))}
                  >
                    {potOptions(p.pot).map((n) => (
                      <option key={n} value={n}>Pot {n}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          );
        })}

      {tab === "members" && (
        <>
          {editing && (
            <div className="card">
              <h3>{editing === "new" ? "Thêm member" : "Sửa member"}</h3>
              <label className="f" htmlFor="m-name">Tên</label>
              <input id="m-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <label className="f" htmlFor="m-pot">Pot</label>
              <select id="m-pot" value={form.pot} onChange={(e) => setForm({ ...form, pot: Number(e.target.value) })}>
                {potOptions(form.pot).map((n) => (
                  <option key={n} value={n}>Pot {n}</option>
                ))}
              </select>
              <label className="f">Vị trí</label>
              <PositionPicker value={form.positions} onChange={(positions) => setForm({ ...form, positions })} />
              <label className="f" htmlFor="m-note">Ghi chú</label>
              <input id="m-note" type="text" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
              <label className="f" htmlFor="m-avatar">Đường dẫn ảnh đại diện (không bắt buộc)</label>
              <input
                id="m-avatar"
                type="text"
                inputMode="url"
                autoCapitalize="none"
                placeholder="https://..."
                value={form.avatar}
                onChange={(e) => setForm({ ...form, avatar: e.target.value })}
              />
              <div className="row gap-top">
                <Avatar src={form.avatar} size={56} />
                <span className="muted">Xem trước. Đường dẫn lỗi hoặc để trống sẽ dùng ảnh mặc định.</span>
              </div>
              <div className="row gap-top">
                <button onClick={closeForm}>Hủy</button>
                <button className="primary grow" onClick={saveMember}>Lưu</button>
              </div>
            </div>
          )}

          <div className="card">
            {players.map((p) => (
              <div className="li" key={p.id}>
                <Avatar src={p.avatar} />
                <span className="n">
                  {p.name}
                  <span className="muted">
                    Pot {p.pot} · {p.positions.length ? p.positions.join(", ") : <b className="warn">chưa có vị trí</b>}
                  </span>
                  {p.note && <span className="muted note1">{p.note}</span>}
                </span>
                <span className="acts">
                  <button className="icon-btn" aria-label={`Sửa ${p.name}`} onClick={() => startEdit(p)}>
                    <Icon name="edit" size={18} />
                  </button>
                  <button className="icon-btn danger" aria-label={`Xóa ${p.name}`} onClick={() => deleteMember(p.id)}>
                    <Icon name="trash" size={18} />
                  </button>
                </span>
              </div>
            ))}
            {players.length === 0 && <span className="muted">Chưa có member nào.</span>}
          </div>

          {!editing && (
            <button className="fab" aria-label="Thêm member" onClick={startNew}>
              <Icon name="plus" size={26} />
            </button>
          )}
        </>
      )}

      <nav className="tabbar" aria-label="Điều hướng quản trị">
        {[["keys", "Key", "key"], ["pots", "Pot", "pot"], ["members", "Member", "users"]].map(([id, label, icon]) => (
          <button
            key={id}
            className={tab === id ? "on" : ""}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => { setTab(id); closeForm(); }}
          >
            <Icon name={icon} />
            <span>{label}</span>
          </button>
        ))}
        <Link href="/">
          <Icon name="home" />
          <span>Trang chủ</span>
        </Link>
      </nav>
    </div>
  );
}