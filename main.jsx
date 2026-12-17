import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  LogOut,
  ListChecks,
  Users,
  Sparkles,
  Plus,
  Check,
  ArrowUp,
} from "lucide-react";
import "./style.css";
const titles = ["Առաջադրանքներ", "AI օգնական", "Թիմ"];
const brand = (
  <strong>
    <Layers /> Team AI
  </strong>
);
const credentials = (
  <>
    <input name="name" placeholder="Մուտքանուն" required maxLength={60} />
    <input
      name="password"
      type="password"
      placeholder="Գաղտնաբառ (12+ նիշ)"
      required
      minLength={12}
      maxLength={256}
    />
  </>
);
function App() {
  const [s, set] = useState(),
    [tab, go] = useState(0),
    [err, error] = useState(""),
    [busy, lock] = useState(false),
    [open, show] = useState(false);
  async function run(path, data, after) {
    lock(true);
    error("");
    try {
      async function api(p, d) {
        let r = await fetch(
          "/api/" + p,
          d
            ? {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Team": "1" },
                body: JSON.stringify(d),
              }
            : {},
        );
        if (r.status === 401) set(null);
        if (!r.ok)
          throw Error(
            {
              401:
                p === "login"
                  ? "Սխալ մուտքանուն կամ գաղտնաբառ"
                  : "Մուտք գործիր նորից",
              409: "Մուտքանունն արդեն զբաղված է",
              422: "Ստուգիր լրացված դաշտերը",
              502: "AI ծառայությունը չպատասխանեց։ Ստուգիր կարգավորումները։",
            }[r.status] || "Գործողությունը չհաջողվեց",
          );
        return r.json();
      }
      if (path) await api(path, data);
      if (path === "logout") {
        set(null);
        go(0);
        show(false);
        return;
      }
      set(await api("state"));
      after?.();
    } catch (e) {
      if (path || e.message !== "Մուտք գործիր նորից")
        error(e instanceof TypeError ? "Ստուգիր կապը սերվերի հետ" : e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  function submit(path) {
    return (e) => {
      e.preventDefault();
      let f = e.currentTarget;
      run(path, Object.fromEntries(new FormData(f)), () => {
        f.reset();
        show(false);
      });
    };
  }
  const msg = err && <p role="alert">{err}</p>;
  if (!s)
    return (
      <main className="login">
        <form onSubmit={submit("login")}>
          {brand}
          <h2>Մուտք աշխատանքային տարածք</h2>
          {credentials}
          {msg}
          <button disabled={busy}>Մուտք գործել</button>
        </form>
      </main>
    );
  const { me, tasks, people, models, history } = s;
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Yerevan",
  });
  const pending = tasks.filter((t) => !t.done),
    late = (t) => !t.done && t.due < today;
  return (
    <>
      <aside>
        {brand}
        <nav>
          {[ListChecks, Sparkles, Users].map((Icon, i) =>
            i === 2 && !me.admin ? null : (
              <button
                key={i}
                disabled={busy}
                className={tab === i ? "active" : ""}
                onClick={() => {
                  go(i);
                  error("");
                  show(false);
                }}
              >
                <Icon />
                {titles[i]}
              </button>
            ),
          )}
        </nav>
        <button disabled={busy} onClick={() => run("logout", {})}>
          <LogOut /> Ելք
        </button>
      </aside>
      <main>
        <header>
          <small>
            {me.admin ? "Կառավարիչ" : "Աշխատակից"} · {me.name}
          </small>
          <small>{today}</small>
        </header>
        <h1>{titles[tab]}</h1>
        {msg}
        {tab === 0 && (
          <>
            <p>Տեղական ցանկ · BB Platform-ը միացված չէ</p>
            <section>
              {[
                pending.length,
                tasks.filter(late).length,
                tasks.length - pending.length,
              ].map((n, i) => (
                <article key={i}>
                  <small>{["Բաց", "Ուշացած", "Ավարտված"][i]}</small>
                  <b>{n}</b>
                </article>
              ))}
            </section>
            <header>
              <h3>{me.admin ? "Թիմի գործերը" : "Իմ գործերը"}</h3>
              <button onClick={() => show(!open)}>
                {open ? (
                  "Փակել"
                ) : (
                  <>
                    <Plus />
                    Ավելացնել
                  </>
                )}
              </button>
            </header>
            {open && (
              <form onSubmit={submit("tasks")}>
                <input
                  name="title"
                  placeholder="Ինչ է պետք անել"
                  maxLength={300}
                  required
                />
                <label>
                  Կատարող
                  <select name="uid" defaultValue={me.id}>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Վերջնաժամկետ
                  <input type="date" required name="due" defaultValue={today} />
                </label>
                <button disabled={busy}>Պահպանել</button>
              </form>
            )}
            {!tasks.length && !open && (
              <article className="empty">
                <ListChecks size={38} />
                <h3>Առաջադրանքներ դեռ չկան</h3>
              </article>
            )}
            {tasks.map((t) => (
              <article className="row" key={t.id}>
                <button
                  aria-label={t.done ? "Վերաբացել" : "Ավարտել"}
                  disabled={busy}
                  className={t.done ? "" : "unchecked"}
                  onClick={() => run("tasks/" + t.id + "/" + !t.done, {})}
                >
                  {!!t.done && <Check />}
                </button>
                <div>
                  {t.done ? <del>{t.title}</del> : t.title}
                  <br />
                  <small>{people.find((p) => p.id === t.uid)?.name}</small>
                </div>
                <small className={late(t) ? "red" : ""}>{t.due}</small>
              </article>
            ))}
          </>
        )}
        {tab === 1 && (
          <>
            {models.length ? (
              <form onSubmit={submit("ask")}>
                <small>
                  Յուրաքանչյուր հարց ուղարկվում է առանձին՝ ընտրված ծառայությանը։
                </small>
                <textarea
                  required
                  name="text"
                  maxLength={6000}
                  placeholder="Գրիր հարցդ"
                />
                <select name="provider">
                  {models.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <button disabled={busy}>
                  <ArrowUp />
                  {busy ? "Սպասիր…" : "Ուղարկել"}
                </button>
              </form>
            ) : (
              <article>AI ծառայություն դեռ միացված չէ։</article>
            )}
            {history.map((h, i) => (
              <article key={i}>
                <small>{h.provider}</small>
                <h3>{h.q}</h3>
                <div style={{ whiteSpace: "pre-wrap" }}>{h.a}</div>
              </article>
            ))}
          </>
        )}
        {tab === 2 && !!me.admin && (
          <>
            <form onSubmit={submit("users")}>
              <h3>Նոր աշխատակից</h3>
              {credentials}
              <button disabled={busy}>Ստեղծել հաշիվ</button>
            </form>
            {people.map((p) => (
              <article key={p.id}>{p.name}</article>
            ))}
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
