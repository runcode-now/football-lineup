"use client";

import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import Avatar, { DEFAULT_AVATAR } from "@/components/Avatar";
import PositionPicker from "@/components/PositionPicker";
import ResultView from "@/components/ResultView";
import { FORMATIONS, MIN_PLAYERS } from "@/lib/constants";

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  return { ok: response.ok, data };
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export default function HomePage() {
  const [codeInput, setCodeInput] = useState("");
  const [code, setCode] = useState("");
  const [keyInfo, setKeyInfo] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [attendeeIds, setAttendeeIds] = useState([]);
  const [guests, setGuests] = useState([]);
  const [formation, setFormation] = useState("2-3-1");
  const [result, setResult] = useState(null);
  const [remaining, setRemaining] = useState(0);

  const [guestName, setGuestName] = useState("");
  const [guestPositions, setGuestPositions] = useState([]);
  const [guestNote, setGuestNote] = useState("");

  const resultRef = useRef(null);
  const isConfirmed = keyInfo?.status === "confirmed";

  // Countdown until the key expires
  useEffect(() => {
    if (!keyInfo || isConfirmed) return;
    const timer = setInterval(() => {
      const left = keyInfo.expiresAt - Date.now();
      setRemaining(left);
      if (left <= 0) {
        setKeyInfo(null);
        setResult(null);
        setError("Key đã hết hạn, đội hình không còn.");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [keyInfo, isConfirmed]);

  async function loadKey(codeToLoad) {
    setError("");
    setBusy(true);
    const { ok, data } = await postJson("/api/key/verify", { code: codeToLoad });
    setBusy(false);

    if (!ok) {
      setError(data.error);
      setKeyInfo(null);
      return;
    }
    setCode(codeToLoad.trim().toUpperCase());
    setKeyInfo(data);
    setResult(data.result);
    if (data.expiresAt) setRemaining(data.expiresAt - Date.now());
    if (data.draft) {
      setAttendeeIds(data.draft.attendeeIds || []);
      setGuests(data.draft.guests || []);
      setFormation(data.draft.formation || "2-3-1");
    }
  }

  function exitKey() {
    setKeyInfo(null);
    setResult(null);
    setCode("");
    setCodeInput("");
    setError("");
    setAttendeeIds([]);
    setGuests([]);
  }

  function toggleAttendee(id) {
    setAttendeeIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
  }

  function toggleAll(on) {
    setAttendeeIds(on ? keyInfo.players.map((p) => p.id) : []);
  }

  function addGuest() {
    if (!guestName.trim()) return;
    setGuests([...guests, { name: guestName.trim(), positions: guestPositions, note: guestNote.trim() }]);
    setGuestName("");
    setGuestPositions([]);
    setGuestNote("");
  }

  async function handleGenerate() {
    setError("");
    setBusy(true);
    const { ok, data } = await postJson("/api/key/generate", { code, attendeeIds, guests, formation });
    setBusy(false);
    if (!ok) {
      setError(data.error);
      return;
    }
    setResult(data.result);
  }

  async function handleConfirm() {
    if (!window.confirm("Chốt đội hình này? Sau khi confirm sẽ không generate lại được.")) return;
    setError("");
    setBusy(true);
    const { ok, data } = await postJson("/api/key/confirm", { code });
    setBusy(false);
    if (!ok) {
      setError(data.error);
      if (data.error.includes("người khác")) loadKey(code);
      return;
    }
    setKeyInfo({ status: "confirmed", result: data.result });
    setResult(data.result);
  }

  async function handleDownload() {
    if (!resultRef.current) return;
    setError("");
    const options = {
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      cacheBust: true,
      pixelRatio: 2,
      // Avatars from hosts without CORS cannot be drawn: use the default icon instead
      imagePlaceholder: DEFAULT_AVATAR,
    };
    try {
      let dataUrl;
      try {
        dataUrl = await toPng(resultRef.current, options);
      } catch {
        dataUrl = await toPng(resultRef.current, { ...options, skipFonts: true });
      }
      const link = document.createElement("a");
      link.download = `doi-hinh-${code}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setError("Không tạo được ảnh, vui lòng thử lại.");
    }
  }

  // Step 1: enter key
  if (!keyInfo) {
    return (
      <div className="container">
        <h1 className="hero">Chia đội hình<br />sân 7 người</h1>
        <p className="muted">Nhập key do quản trị viên cấp để bắt đầu.</p>
        <div className="card">
          <label className="f" htmlFor="key-input">Key</label>
          <input
            id="key-input"
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && codeInput && !busy && loadKey(codeInput)}
          />
          {error && <div className="err">{error}</div>}
          <button
            className="primary block gap-top"
            disabled={busy || !codeInput}
            onClick={() => loadKey(codeInput)}
          >
            Vào
          </button>
        </div>
        <a className="hidden-admin-link" href="/admin" aria-label="Admin" />
      </div>
    );
  }

  // Confirmed: view only
  if (isConfirmed) {
    return (
      <div className="container">
        <div className="row between">
          <h2>Đội hình đã chốt</h2>
          <button className="small" onClick={exitKey}>Thoát</button>
        </div>
        <p className="muted">Key {code} · chỉ xem và tải về.</p>
        <div ref={resultRef}>
          <ResultView result={result} />
        </div>
        {error && <div className="err">{error}</div>}
        <button className="primary block gap-top" onClick={handleDownload}>Tải ảnh đội hình</button>
      </div>
    );
  }

  // Active key: choose players and generate
  const selectedCount = attendeeIds.length + guests.length;
  const allSelected = keyInfo.players.length > 0 && attendeeIds.length === keyInfo.players.length;

  return (
    <div className="container">
      <div className="top row between">
        <div>
          <div className="muted">Key hết hạn sau</div>
          <div className="cd">{formatTime(remaining)}</div>
        </div>
        <button className="small" onClick={exitKey}>Thoát</button>
      </div>

      <div className="card">
        <h3>1. Ai có mặt hôm nay?</h3>
        <label className="li">
          <input type="checkbox" checked={allSelected} onChange={(e) => toggleAll(e.target.checked)} />
          <span className="n"><b>Chọn tất cả</b></span>
        </label>
        {keyInfo.players.map((player) => (
          <label className="li" key={player.id}>
            <input
              type="checkbox"
              checked={attendeeIds.includes(player.id)}
              onChange={() => toggleAttendee(player.id)}
            />
            <Avatar src={player.avatar} />
            <span className="n">
              {player.name}
              <br />
              <span className="muted">
                {player.positions.join(", ") || "Chưa rõ vị trí"}
                {player.note ? ` · ${player.note}` : ""}
              </span>
            </span>
          </label>
        ))}
        {guests.map((guest, index) => (
          <div className="li" key={`guest-${index}`}>
            <span style={{ width: 22, flex: "none" }} />
            <Avatar />
            <span className="n">
              {guest.name} <span className="chip">Khách</span>
              <br />
              <span className="muted">
                {guest.positions.join(", ") || "Chưa rõ vị trí"}
                {guest.note ? ` · ${guest.note}` : ""}
              </span>
            </span>
            <button className="small" onClick={() => setGuests(guests.filter((_, i) => i !== index))}>
              Xóa
            </button>
          </div>
        ))}
        <p className="muted">
          Đã chọn {selectedCount} người
          {selectedCount < MIN_PLAYERS ? ` (cần ít nhất ${MIN_PLAYERS} để chia đội)` : ""}
        </p>

        <details>
          <summary>+ Thêm khách mời</summary>
          <label className="f" htmlFor="guest-name">Tên</label>
          <input id="guest-name" type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
          <label className="f">Vị trí</label>
          <PositionPicker value={guestPositions} onChange={setGuestPositions} />
          <label className="f" htmlFor="guest-note">Ghi chú</label>
          <input id="guest-note" type="text" value={guestNote} onChange={(e) => setGuestNote(e.target.value)} />
          <button className="primary gap-top" onClick={addGuest}>Thêm khách</button>
        </details>
      </div>

      <div className="card">
        <h3>2. Chọn sơ đồ</h3>
        <p className="muted" style={{ margin: "-4px 0 8px" }}>Các đội đá cùng một sơ đồ.</p>
        <div className="fm">
          {Object.keys(FORMATIONS).map((name) => (
            <label key={name}>
              <input
                type="radio"
                name="formation"
                value={name}
                checked={formation === name}
                onChange={() => setFormation(name)}
              />
              <span>{name}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>3. Chia đội</h3>
        <button
          className="primary block"
          disabled={busy || selectedCount < MIN_PLAYERS}
          onClick={handleGenerate}
        >
          {result ? "Generate lại" : "Generate"}
        </button>
        {error && <div className="err">{error}</div>}

        {result && (
          <div className="gap-top">
            <ResultView result={result} />
            <p className="muted">
              Chưa hài lòng thì bấm Generate lại. Bấm Confirm là chốt và key hết hiệu lực.
            </p>
            <button className="primary block" disabled={busy} onClick={handleConfirm}>
              Confirm đội hình
            </button>
          </div>
        )}
      </div>
      <a className="hidden-admin-link" href="/admin" aria-label="Admin" />
    </div>
  );
}
