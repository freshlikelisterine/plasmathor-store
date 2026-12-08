"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CheckoutText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatLei } from "@/lib/format";
import { clearCart } from "@/lib/cart";
import { useCart } from "./Cart";
import { Rich } from "./LegalText";
import { Arrow, Chevron } from "./Icons";
import s from "./Checkout.module.css";

type Data = {
  email: string;
  phone: string;
  country: string;
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  region: string;
  postcode: string;
  company: boolean;
  companyName: string;
  vatId: string;
  regNo: string;
  companyAddress: string;
  payment: "cod" | "card";
  note: string;
  terms: boolean;
};
type Key = keyof Data;
type TextKey = "email" | "phone" | "firstName" | "lastName" | "address" | "city" | "region" | "postcode" | "companyName" | "vatId" | "regNo" | "companyAddress";

const STEPS = ["details", "payment", "review"] as const;
type StepName = (typeof STEPS)[number];
// The fields each step checks before it lets you go on.
const STEP_KEYS: Record<StepName, Key[]> = {
  details: ["email", "phone", "firstName", "lastName", "address", "city", "region", "postcode"],
  payment: ["companyName", "vatId", "companyAddress"],
  review: ["terms"],
};

const tag: Record<Locale, string> = { ro: "ro-RO", en: "en-GB", it: "it-IT" };
const SHOP_EMAIL = "contact@plasmathor.ro";
// Countries the address form offers: Romania, its neighbours, the EU, and the other markets the store ships to most.
const COUNTRIES = [
  "RO", "MD", "IT", "AT", "BE", "BG", "CH", "CY", "CZ", "DE", "DK", "EE", "ES", "FI", "FR", "GB", "GR", "HR", "HU",
  "IE", "LT", "LU", "LV", "MT", "NL", "NO", "PL", "PT", "RS", "SE", "SI", "SK", "UA", "US", "CA",
];
// Romania's 41 counties and Bucharest, as couriers spell them.
const COUNTIES = [
  "Alba", "Arad", "Argeș", "Bacău", "Bihor", "Bistrița-Năsăud", "Botoșani", "Brăila", "Brașov", "București", "Buzău",
  "Călărași", "Caraș-Severin", "Cluj", "Constanța", "Covasna", "Dâmbovița", "Dolj", "Galați", "Giurgiu", "Gorj",
  "Harghita", "Hunedoara", "Ialomița", "Iași", "Ilfov", "Maramureș", "Mehedinți", "Mureș", "Neamț", "Olt", "Prahova",
  "Sălaj", "Satu Mare", "Sibiu", "Suceava", "Teleorman", "Timiș", "Tulcea", "Vâlcea", "Vaslui", "Vrancea",
].sort((a, b) => a.localeCompare(b, "ro"));
// Couriers need the county (Romania) or the province (Italy). Cash on delivery only works inside Romania.
const needsRegion = (country: string) => country === "RO" || country === "IT";
const codAllowed = (country: string) => country === "RO";

const noop = () => () => {};

// Card and wallet marks (payment_icons, MIT), shown by the step buttons and on the card tile.
const MARKS = [
  { file: "visa", name: "Visa" },
  { file: "mastercard", name: "Mastercard" },
  { file: "apple-pay", name: "Apple Pay" },
  { file: "google-pay", name: "Google Pay" },
];

function PayMarks({ className }: { className?: string }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return (
    <span className={className}>
      {MARKS.map((m) => (
        <Image key={m.file} src={`${base}/pay/${m.file}.svg`} alt={m.name} width={38} height={24} unoptimized />
      ))}
    </span>
  );
}

// The step lives in the address (?step=payment), so the browser's back and forward buttons move between steps.
const stepFromUrl = (): StepName => {
  const q = new URLSearchParams(window.location.search).get("step");
  return (STEPS as readonly string[]).includes(q ?? "") ? (q as StepName) : "details";
};

// Three steps as stacked cards: details (contact and address, country first so payment knows what it may offer),
// payment (method, invoice, note), review (the terms and the order button). A finished step folds to a line with
// Edit; the next one waits below. The order sits in a white card beside them (a fold-out bar on phones), opening
// with a big display of the dearest product. POST /api/orders takes the order (the
// server recounts prices from the catalogue); if it cannot be reached, the order goes out as a ready-made e-mail.
export function Checkout({ t, locale }: { t: CheckoutText; locale: Locale }) {
  const { lines, subtotal, cart, show } = useCart();
  const ready = useSyncExternalStore(noop, () => true, () => false); // the saved cart is only known in the browser
  const [data, setData] = useState<Data>({
    email: "",
    phone: "",
    country: locale === "it" ? "IT" : "RO",
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    region: "",
    postcode: "",
    company: false,
    companyName: "",
    vatId: "",
    regNo: "",
    companyAddress: "",
    payment: "cod",
    note: "",
    terms: false,
  });
  const [step, setStep] = useState<StepName>("details");
  const [touched, setTouched] = useState<Set<Key>>(new Set());
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "done">("idle");
  const [sentTo, setSentTo] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [hero, setHero] = useState<string | null>(null); // the product in the big display (default: the dearest)
  const top = useRef<HTMLDivElement>(null);
  const stepIndex = STEPS.indexOf(step);

  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([tag[locale]], { type: "region" });
    return COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
      a.name.localeCompare(b.name, tag[locale])
    );
  }, [locale]);
  const countryName = countries.find((c) => c.code === data.country)?.name ?? data.country;

  // What is wrong with a field right now (nothing for fields that are fine or not asked for).
  const problem = (k: Key): string | undefined => {
    const empty = typeof data[k] === "string" && !(data[k] as string).trim();
    switch (k) {
      case "email":
        return empty ? t.required : /^\S+@\S+\.\S+$/.test(data.email.trim()) ? undefined : t.invalidEmail;
      case "phone":
      case "firstName":
      case "lastName":
      case "address":
      case "city":
      case "postcode":
        return empty ? t.required : undefined;
      case "region":
        return needsRegion(data.country) && empty ? t.required : undefined;
      case "companyName":
      case "vatId":
      case "companyAddress":
        return data.company && empty ? t.required : undefined;
      case "terms":
        return data.terms ? undefined : t.termsRequired;
      default:
        return undefined;
    }
  };
  // Errors show once a field has been left (or its step's button pressed), and go as soon as it is fixed.
  const shown = (k: Key) => (touched.has(k) ? problem(k) : undefined);
  const touch = (...keys: Key[]) => setTouched((prev) => new Set([...prev, ...keys]));

  const set = <K extends Key>(key: K, value: Data[K]) =>
    setData((d) => {
      const next = { ...d, [key]: value };
      if (key === "country") {
        next.region = "";
        if (!codAllowed(next.country) && next.payment === "cod") next.payment = "card";
      }
      return next;
    });

  const toTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // The step's button: check its fields, jump to the first wrong one, or move on.
  const next = (ev: FormEvent) => {
    ev.preventDefault();
    const keys = STEP_KEYS[step];
    touch(...keys);
    const first = keys.find((k) => problem(k));
    if (first) {
      document.getElementById(`c-${first}`)?.focus();
      return;
    }
    if (step === "review") return send();
    goTo(STEPS[stepIndex + 1]);
  };

  // Forward adds a history entry; backward walks back through them, so the history is always
  // details -> payment -> review and the page's "Back" and the browser's agree.
  const goTo = (name: StepName) => {
    const diff = STEPS.indexOf(name) - stepIndex;
    if (diff > 0) window.history.pushState(null, "", `?step=${name}`);
    if (diff < 0) window.history.go(diff);
    setStep(name);
    setStatus((st) => (st === "error" ? "idle" : st));
    toTop();
  };

  // The first step that is not filled in yet, so back/forward (or a reloaded address) never lands past it.
  const reachable = (target: StepName): StepName => {
    for (const name of STEPS.slice(0, STEPS.indexOf(target))) if (STEP_KEYS[name].some((k) => problem(k))) return name;
    return target;
  };
  const reachableRef = useRef(reachable);
  useEffect(() => {
    reachableRef.current = reachable;
  });

  useEffect(() => {
    // A reloaded page starts at the beginning, with a clean address.
    if (window.location.search.includes("step=")) window.history.replaceState(null, "", window.location.pathname);
    const onPop = () => {
      setStep(reachableRef.current(stepFromUrl()));
      setStatus((st) => (st === "error" ? "idle" : st));
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const mailto = () => {
    const order = lines.map((l) => `${l.qty} x ${l.name} - ${formatLei(l.qty * l.price, locale)}`).join("\n");
    const who = [
      `${data.firstName} ${data.lastName}`,
      data.email,
      data.phone,
      `${data.address}, ${data.postcode} ${data.city}${data.region ? `, ${data.region}` : ""}, ${countryName}`,
      data.company ? `${data.companyName}, ${data.vatId}${data.regNo ? `, ${data.regNo}` : ""}, ${data.companyAddress}` : "",
      `${t.payment}: ${data.payment === "cod" ? t.cod : t.card}`,
      data.note ? `${t.note}: ${data.note}` : "",
    ].filter(Boolean);
    const body = `${order}\n${t.subtotal}: ${formatLei(subtotal, locale)}\n\n${who.join("\n")}`;
    return `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(body)}`;
  };

  const send = async () => {
    setStatus("sending");
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const res = await fetch(`${base}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, locale, lines: lines.map(({ handle, qty }) => ({ handle, qty })) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setSentTo(data.email.trim());
      clearCart();
      setStatus("done");
      toTop();
    } catch {
      setStatus("error");
    }
  };

  // A text field with its label, hint and error; a small tick appears once it has been filled in correctly.
  const field = (key: TextKey, opts: { type?: string; auto?: string; hint?: string; optional?: boolean; wide?: boolean; inputMode?: "tel" | "email" } = {}) => {
    const id = `c-${key}`;
    const err = shown(key);
    const describedBy = [opts.hint && `${id}-hint`, err && `${id}-err`].filter(Boolean).join(" ") || undefined;
    return (
      <div className={`${s.field} ${opts.wide ? s.wide : ""}`}>
        <label htmlFor={id}>
          {t[key]}
          {opts.optional && <span className={s.optional}> ({t.optional})</span>}
        </label>
        <input
          id={id}
          type={opts.type ?? "text"}
          value={data[key]}
          onChange={(e) => set(key, e.target.value)}
          onBlur={() => touch(key)}
          autoComplete={opts.auto}
          inputMode={opts.inputMode}
          aria-invalid={err ? true : undefined}
          aria-describedby={describedBy}
          data-valid={touched.has(key) && !err && data[key].trim() !== "" ? true : undefined}
        />
        {opts.hint && (
          <p id={`${id}-hint`} className={s.hint}>
            {opts.hint}
          </p>
        )}
        {err && (
          <p id={`${id}-err`} className={s.error}>
            {err}
          </p>
        )}
      </div>
    );
  };

  // Before the saved cart is read: just the title, so an empty cart never flashes.
  if (!ready)
    return (
      <div className={s.page}>
        <div className={s.inner}>
          <h1 className={s.title}>{t.title}</h1>
        </div>
      </div>
    );

  if (status === "done")
    return (
      <div className={s.page}>
        <div ref={top} className={s.message} role="status">
          <span className={s.doneMark} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30">
              <path d="m5.5 12.5 4 4 9-9.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h1 className={s.title}>{t.doneTitle}</h1>
          <p className={s.lead}>{t.doneText.replace("{email}", sentTo)}</p>
          <Link href={`/${locale}`} className={s.button}>
            {t.doneCta}
            <Arrow />
          </Link>
        </div>
      </div>
    );

  if (lines.length === 0)
    return (
      <div className={s.page}>
        <div className={s.message}>
          <h1 className={s.title}>{t.emptyTitle}</h1>
          <Link href={cart.shopHref} className={s.button}>
            {t.emptyCta}
            <Arrow />
          </Link>
        </div>
      </div>
    );

  // ---------- What each step asks ----------

  const details = (
    <>
      <fieldset className={s.group}>
        <legend className={s.groupTitle}>{t.contact}</legend>
        <div className={s.fields}>
          {field("email", { type: "email", auto: "email", hint: t.emailHint, inputMode: "email" })}
          {field("phone", { type: "tel", auto: "tel", hint: t.phoneHint, inputMode: "tel" })}
        </div>
      </fieldset>
      <fieldset className={s.group}>
        <legend className={s.groupTitle}>{t.delivery}</legend>
        <div className={s.fields}>
          <div className={`${s.field} ${s.wide}`}>
            <label htmlFor="c-country">{t.country}</label>
            <select
              id="c-country"
              className={s.select}
              value={data.country}
              onChange={(e) => set("country", e.target.value)}
              autoComplete="country"
            >
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {field("firstName", { auto: "given-name" })}
          {field("lastName", { auto: "family-name" })}
          {field("address", { auto: "street-address", hint: t.addressHint, wide: true })}
          {field("city", { auto: "address-level2" })}
          {data.country === "RO" ? (
            <div className={s.field}>
              <label htmlFor="c-region">{t.county}</label>
              <select
                id="c-region"
                className={s.select}
                value={data.region}
                onChange={(e) => set("region", e.target.value)}
                onBlur={() => touch("region")}
                autoComplete="address-level1"
                aria-invalid={shown("region") ? true : undefined}
                aria-describedby={shown("region") ? "c-region-err" : undefined}
                data-empty={!data.region || undefined}
              >
                <option value="" disabled>
                  {t.choose}
                </option>
                {COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {shown("region") && (
                <p id="c-region-err" className={s.error}>
                  {shown("region")}
                </p>
              )}
            </div>
          ) : (
            field("region", { auto: "address-level1", optional: !needsRegion(data.country) })
          )}
          {field("postcode", { auto: "postal-code" })}
        </div>
      </fieldset>
    </>
  );

  const payment = (
    <>
      <fieldset className={s.group}>
        <legend className={s.srOnly}>{t.payment}</legend>
        <div className={s.choices}>
          {(["card", "cod"] as const)
            .filter((v) => v === "card" || codAllowed(data.country))
            .map((v) => (
              <label key={v} className={s.choice}>
                <input type="radio" name="payment" value={v} checked={data.payment === v} onChange={() => set("payment", v)} />
                <span className={s.choiceText}>
                  <span className={s.choiceTitle}>{v === "cod" ? t.cod : t.card}</span>
                  <span className={s.choiceNote}>{v === "cod" ? t.codText : t.cardText}</span>
                </span>
                {v === "card" && <PayMarks className={s.marks} />}
              </label>
            ))}
        </div>
        {!codAllowed(data.country) && <p className={s.hint}>{t.codOnlyRo}</p>}
      </fieldset>
      <fieldset className={s.group}>
        <legend className={s.srOnly}>{t.invoice}</legend>
        <label className={s.switchRow}>
          <span>{t.company}</span>
          <input
            type="checkbox"
            role="switch"
            className={s.switch}
            checked={data.company}
            onChange={(e) => set("company", e.target.checked)}
          />
        </label>
        <div className={s.fold} data-open={data.company} inert={!data.company}>
          <div className={s.foldClip}>
            <div className={s.fields}>
              {field("companyName", { auto: "organization", wide: true })}
              {field("vatId")}
              {field("regNo", { optional: true })}
              {field("companyAddress", { wide: true })}
            </div>
          </div>
        </div>
      </fieldset>
      <div className={s.field}>
        <label htmlFor="c-note">
          {t.note}
          <span className={s.optional}> ({t.optional})</span>
        </label>
        <input id="c-note" type="text" value={data.note} onChange={(e) => set("note", e.target.value)} />
      </div>
    </>
  );

  const review = (
    <div className={s.finish}>
      <label className={s.check}>
        <input
          id="c-terms"
          type="checkbox"
          checked={data.terms}
          onChange={(e) => {
            set("terms", e.target.checked);
            touch("terms");
          }}
          aria-invalid={shown("terms") ? true : undefined}
          aria-describedby={shown("terms") ? "c-terms-err" : undefined}
        />
        <span>
          <Rich text={t.terms} />
        </span>
      </label>
      {shown("terms") && (
        <p id="c-terms-err" className={s.error}>
          {shown("terms")}
        </p>
      )}
      <p className={s.privacy}>
        <Rich text={t.privacy} />
      </p>
      {status === "error" && (
        <div className={s.alert} role="alert">
          <p className={s.alertTitle}>{t.errorTitle}</p>
          <p>{t.errorText}</p>
          <a href={mailto()} className={s.alertLink}>
            {t.errorMail}
            <Arrow />
          </a>
        </div>
      )}
    </div>
  );

  // What a finished step folds down to.
  const folded: Record<StepName, string[]> = {
    details: [
      [`${data.firstName} ${data.lastName}`.trim(), data.email, data.phone].filter(Boolean).join(" · "),
      [data.address, `${data.postcode} ${data.city}`.trim(), data.region, countryName].filter(Boolean).join(", "),
    ],
    payment: [
      data.payment === "cod" ? t.cod : t.card,
      `${t.invoice}: ${data.company ? [data.companyName, data.vatId].filter(Boolean).join(", ") : t.personInvoice}`,
      data.note.trim() ? `${t.note}: ${data.note.trim()}` : "",
    ].filter(Boolean),
    review: [],
  };
  const bodies: Record<StepName, ReactNode> = { details, payment, review };
  const buttonText: Record<StepName, string> = { details: t.toPayment, payment: t.toReview, review: t.submit };

  // One card per step: done = a folded line with Edit, current = open, next = waiting.
  const card = (name: StepName, i: number) => {
    const state = i < stepIndex ? "done" : i === stepIndex ? "current" : "next";
    const title = t.steps[name];
    if (state === "done")
      return (
        <section key={name} className={s.card} data-state="done">
          <span className={s.dot} data-state="done" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="14" height="14">
              <path d="m4.8 10.4 3.3 3.3 7.1-7.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className={s.cardText}>
            <h2 className={s.cardTitle}>{title}</h2>
            {folded[name].map((line, j) => (
              <p key={j} className={s.cardLine}>
                {line}
              </p>
            ))}
          </div>
          <button type="button" className={s.edit} onClick={() => goTo(name)} aria-label={`${t.edit}: ${title}`}>
            {t.edit}
          </button>
        </section>
      );
    if (state === "next")
      return (
        <section key={name} className={s.card} data-state="next">
          <span className={s.dot} aria-hidden="true" />
          <div className={s.cardText}>
            <h2 className={s.cardTitle}>{title}</h2>
            <p className={s.cardLine}>{t.nextText[name as "payment" | "review"]}</p>
          </div>
        </section>
      );
    return (
      <section key={name} className={s.card} data-state="current" aria-current="step">
        <h2 className={s.openTitle}>{title}</h2>
        <div className={s.pane}>{bodies[name]}</div>
        <div className={s.actions}>
          <button type="submit" className={s.button} disabled={status === "sending"}>
            {status === "sending" ? t.sending : buttonText[name]}
            {status !== "sending" && <Arrow />}
          </button>
          {name === "details" && <PayMarks className={s.marks} />}
        </div>
      </section>
    );
  };

  // ---------- The order: a big product display, then the lines and totals ----------
  const heroLine = lines.find((l) => l.handle === hero) ?? [...lines].sort((a, b) => b.price - a.price)[0];

  const summary = (
    <aside className={s.summary} data-open={summaryOpen} aria-label={t.summary}>
      <button
        type="button"
        className={s.summaryToggle}
        aria-expanded={summaryOpen}
        aria-controls="checkout-summary"
        onClick={() => setSummaryOpen((v) => !v)}
      >
        <span>{summaryOpen ? t.hideSummary : t.showSummary}</span>
        <Chevron className={s.summaryChevron} />
        <span className={s.summaryToggleTotal}>{formatLei(subtotal, locale)}</span>
      </button>
      <div id="checkout-summary" className={s.summaryWrap}>
        <div className={s.summaryClip}>
          <div className={s.summaryBody}>
            <div className={s.hero}>
              <Image
                key={heroLine.handle}
                src={heroLine.image}
                alt={heroLine.name}
                width={heroLine.size}
                height={heroLine.size}
                sizes="(max-width: 999px) 70vw, 15rem"
                className={s.heroImg}
              />
              {lines.length > 1 && (
                <div className={s.thumbs}>
                  {lines.map((l) => (
                    <button
                      key={l.handle}
                      type="button"
                      className={s.thumb}
                      aria-label={`${t.view}: ${l.name}`}
                      aria-pressed={l.handle === heroLine.handle}
                      onClick={() => setHero(l.handle)}
                    >
                      <Image src={l.image} alt="" width={l.size} height={l.size} sizes="40px" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={s.summaryText}>
              <div className={s.summaryHead}>
                <h2 className={s.summaryTitle}>{t.summary}</h2>
                <button type="button" className={s.edit} onClick={show}>
                  {t.edit}
                </button>
              </div>
              <ul className={s.items}>
                {lines.map((l) => (
                  <li key={l.handle}>
                    <span>
                      {l.name} <span className={s.qty}>× {l.qty}</span>
                    </span>
                    <span className={s.itemTotal}>{formatLei(l.qty * l.price, locale)}</span>
                  </li>
                ))}
              </ul>
              <dl className={s.totals}>
                <div>
                  <dt>{t.subtotal}</dt>
                  <dd>{formatLei(subtotal, locale)}</dd>
                </div>
                <div>
                  <dt>{t.shipping}</dt>
                  <dd className={s.pending}>{t.shippingPending}</dd>
                </div>
                <div className={s.grand}>
                  <dt>{t.total}</dt>
                  <dd>{formatLei(subtotal, locale)}</dd>
                </div>
              </dl>
              <p className={s.vat}>{t.vat}</p>
              <p className={s.reassure}>
                {t.reassure.map((r) => (
                  <span key={r}>{r}</span>
                ))}
                <a href={t.help.href} target="_blank" rel="noopener noreferrer">
                  {t.help.label}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <div ref={top} className={s.page}>
      <div className={s.inner}>
        <h1 className={s.title}>{t.title}</h1>
        {summary}
        <form className={s.cards} onSubmit={next} noValidate>
          {STEPS.map((name, i) => card(name, i))}
        </form>
      </div>
    </div>
  );
}
