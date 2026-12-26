// Runs first on every page of the admin's trial copy (made by scripts/admin-demo.mjs). The pages are saved as files, so:
// links open the saved page, lists can be searched, and anything that would save only says that it does not.
(() => {
  const real = window.fetch;
  // The framework fetches linked pages ahead; here every page is a file of its own.
  window.fetch = (url, o) => (new Headers(o?.headers).has("rsc") ? new Promise(() => {}) : real(url, o));

  const admin = location.pathname.replace(/\/admin\/.*$/, "/admin/");
  const say = (text) => {
    document.getElementById("demo-note")?.remove();
    const note = Object.assign(document.createElement("div"), { id: "demo-note", role: "status", textContent: text });
    note.style.cssText =
      "position:fixed;z-index:99;left:50%;bottom:6rem;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 2rem);padding:.8rem 1.3rem;border-radius:14px;background:#1c1a1d;color:#fff;font-size:1rem;line-height:1.4;box-shadow:0 12px 32px rgb(28 26 29/.3)";
    document.documentElement.append(note);
    setTimeout(() => note.remove(), 4500);
  };

  // Plain links: the browser opens the file itself.
  window.addEventListener("click", (e) => { if (e.target.closest?.("a[href]")) e.stopImmediatePropagation(); }, true);

  const big = () => localStorage.getItem("demo-rows") === "big";
  window.addEventListener("submit", (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    const form = e.target;
    const rows = e.submitter?.name === "rows" && e.submitter.value;
    const list = location.pathname.slice(admin.length).split("/")[0];
    if (rows) {
      localStorage.setItem("demo-rows", rows);
      const here = location.pathname.replace(/-?big\/$/, "").replace(/\/?$/, "/");
      const at = here === `${admin}${list}/` ? `${here}big/` : here.replace(/\/$/, "-big/");
      location.assign((rows === "big" ? at : here) + location.search);
    } else if (form.getAttribute("role") === "search") {
      const q = new FormData(form).get("q").trim();
      const all = { orders: "orders/tab-all/", customers: "customers/", products: "products/" }[list];
      location.assign(admin + all + (q ? `?q=${encodeURIComponent(q)}` : ""));
    } else if (form.querySelector('[name="from"]')) say("În versiunea de probă merg doar perioadele gata făcute.");
    else if (/Ieși din cont/.test(form.textContent)) location.assign(admin.replace(/admin\/$/, "ro/"));
    else say("Versiune de probă: aici nu se salvează nimic.");
  }, true);

  const plain = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  async function search(q) {
    const list = location.pathname.slice(admin.length).split("/")[0];
    const base = { orders: "orders/tab-all", customers: "customers", products: "products" }[list];
    const words = plain(q).split(/\s+/);
    const found = [];
    for (let page = 1; page < 50; page++) {
      const at = page === 1 ? `${base}/` : list === "orders" ? `${base}-page-${page}/` : `${base}/group-all-page-${page}/`;
      const res = await real(admin + at);
      if (!res.ok) break;
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      for (const row of doc.querySelectorAll("main ul > li")) if (row.querySelector(`a[href^="${admin}${list}/"]`) && words.every((w) => plain(row.textContent).includes(w))) found.push(row);
      if (list === "products") break;
    }
    const rows = [...document.querySelectorAll("main ul")].filter((ul) => ul.querySelector(`li > a[href^="${admin}${list}/"]`));
    if (!rows.length) return;
    rows[0].replaceChildren(...found.map((row) => document.importNode(row, true)));
    for (const ul of rows.slice(1)) (ul.closest("section") ?? ul).remove();
    rows[0].closest("section")?.querySelector("h2")?.remove();
    const field = document.querySelector('main [type="search"]');
    if (field) field.value = q;
    say(found.length ? `Rezultate pentru „${q}”: ${found.length}` : `Nimic găsit pentru „${q}”.`);
  }

  window.addEventListener("load", () => setTimeout(() => {
    // The size of the rows chosen before.
    const wanted = big() && /^(orders|customers)\/([a-z-]*\d*\/)?$/.test(location.pathname.slice(admin.length)) && !/big\/$/.test(location.pathname);
    const button = wanted && !new URLSearchParams(location.search).get("q") && document.querySelector('main [name="rows"][value="big"]');
    if (button) return button.click();
    const q = new URLSearchParams(location.search).get("q");
    if (q) search(q);
    else if (!sessionStorage.getItem("demo-hello")) {
      sessionStorage.setItem("demo-hello", "1");
      say("Versiune de probă, cu comenzi inventate. Poți apăsa orice.");
    }
  }, 300));
})();
