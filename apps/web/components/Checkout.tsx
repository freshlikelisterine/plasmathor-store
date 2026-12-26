"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CheckoutText } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { formatLei } from "@/lib/format";
import { clearCart } from "@/lib/cart";
import { codeFrom, codeOff, type Code } from "@/lib/code";
import { validCui } from "@/lib/cui";
import { codCountry, COUNTIES, COUNTRIES, needsRegion } from "@/lib/places";
import { codAllowed, deliveryPrice, type StoreSettings } from "@/lib/settings";
import { useCart } from "./Cart";
import { Formula } from "./Formula";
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
  sameSeat: boolean; // the registered office is at the delivery address
  companyCountry: string;
  companyAddress: string;
  companyCity: string;
  companyRegion: string;
  payment: "cod" | "card";
  note: string;
  terms: boolean;
};
type Key = keyof Data;
type TextKey = "email" | "phone" | "firstName" | "lastName" | "address" | "city" | "region" | "postcode" | "companyName" | "vatId" | "regNo" | "companyAddress" | "companyCity" | "companyRegion";

const STEPS = ["details", "payment", "review"] as const;
type StepName = (typeof STEPS)[number];
// The fields each step checks before it lets you go on.
const STEP_KEYS: Record<StepName, Key[]> = {
  details: ["email", "phone", "companyName", "vatId", "companyAddress", "companyCity", "companyRegion", "firstName", "lastName", "address", "city", "region", "postcode"],
  payment: [],
  review: ["terms"],
};

const tag: Record<Locale, string> = { ro: "ro-RO", en: "en-GB", it: "it-IT" };
const SHOP_EMAIL = "contact@plasmathor.ro";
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
// What was typed, kept for this tab only while the customer is on Stripe's payment page, so coming back without paying
// does not mean filling it all in again. `request` marks the order: sending the same one again reopens its payment page.
const DRAFT = "plasmathor-checkout";
type Draft = { data: Data; code: Code | null; request: { id: string; body: string } };

function takeDraft(): Draft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    sessionStorage.removeItem(DRAFT);
    return draft;
  } catch {
    return null;
  }
}

const stepFromUrl = (): StepName => {
  const q = new URLSearchParams(window.location.search).get("step");
  return (STEPS as readonly string[]).includes(q ?? "") ? (q as StepName) : "details";
};

// Three steps as stacked cards: details (contact, company if any, address, country first so payment knows what
// it may offer), payment (method, note), review (the terms and the order button). A finished step folds to a line with
// Edit; the next one waits below. The order sits in a white card beside them (a fold-out bar on phones), opening
// with a big display of the dearest product. POST /api/orders takes the order (the
// server recounts prices from the catalogue) and, for a card, answers with Stripe's payment page; the customer comes back
// to ?paid=<number> or ?unpaid=1. If the server cannot be reached, the order goes out as a ready-made e-mail.
export function Checkout({ t, locale, settings }: { t: CheckoutText; locale: Locale; settings: StoreSettings }) {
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
    sameSeat: true,
    companyCountry: "RO",
    companyAddress: "",
    companyCity: "",
    companyRegion: "",
    payment: "cod",
    note: "",
    terms: false,
  });
  const [step, setStep] = useState<StepName>("details");
  const [touched, setTouched] = useState<Set<Key>>(new Set());
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "changed" | "code" | "unpaid" | "done">("idle");
  const [sentTo, setSentTo] = useState("");
  const [number, setNumber] = useState("");
  const request = useRef<Draft["request"] | null>(null);
  const [code, setCode] = useState<Code | null>(null);
  const [typedCode, setTypedCode] = useState<string | null>(null); // null = the field is not open
  const [codeState, setCodeState] = useState<"idle" | "checking" | "wrong" | "failed">("idle");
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
  const nameOf = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
  const countryName = nameOf(data.country);
  const discount = codeOff(subtotal, code);
  const delivery = deliveryPrice(settings, data.country, subtotal - discount); // null: confirmed by e-mail, and nothing is paid online until then
  const total = subtotal - discount + (delivery ?? 0);
  const cod = codAllowed(settings, data.country, total);
  const method = cod ? data.payment : "card"; // cash stops being possible when the country or the total changes
  const deliveryText = delivery === null ? t.shippingPending : delivery === 0 ? t.shippingFree : formatLei(delivery, locale);
  const seatCountry = data.sameSeat ? data.country : data.companyCountry; // where the company is registered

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
        return data.company && empty ? t.required : undefined;
      case "vatId":
        if (!data.company) return undefined;
        return empty ? t.required : seatCountry !== "RO" || validCui(data.vatId) ? undefined : t.invalidCui;
      case "companyAddress":
      case "companyCity":
        return data.company && !data.sameSeat && empty ? t.required : undefined;
      case "companyRegion":
        return data.company && !data.sameSeat && needsRegion(data.companyCountry) && empty ? t.required : undefined;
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
      }
      if (key === "companyCountry") next.companyRegion = "";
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
    setStatus((st) => (st === "sending" || st === "done" ? st : "idle"));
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
    // Back from the payment page, paid or not. Otherwise a reloaded page starts at the beginning. The address is cleaned.
    const query = new URLSearchParams(window.location.search);
    const draft = takeDraft();
    const paid = query.get("paid");
    if (paid && /^\d+$/.test(paid)) {
      setSentTo(draft?.data.email.trim() ?? "");
      setNumber(paid);
      setStatus("done");
      clearCart();
    } else if (draft) {
      setData({ ...draft.data, terms: false });
      setCode(draft.code ?? null);
      request.current = draft.request;
      setStatus("unpaid");
    }
    if (query.size) window.history.replaceState(null, "", window.location.pathname);
    // The browser may bring this page back exactly as it was left, still "sending".
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      takeDraft();
      setStatus("idle");
    };
    window.addEventListener("pageshow", onShow);
    const onPop = () => {
      setStep(reachableRef.current(stepFromUrl()));
      setStatus((st) => (st === "sending" || st === "done" ? st : "idle"));
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // Who the invoice is made out to: nothing for a person, the company with its registered office otherwise.
  const company = data.company
    ? {
        name: data.companyName.trim(),
        vatId: data.vatId.trim(),
        regNo: data.regNo.trim(),
        country: seatCountry,
        address: (data.sameSeat ? data.address : data.companyAddress).trim(),
        city: (data.sameSeat ? data.city : data.companyCity).trim(),
        region: (data.sameSeat ? data.region : data.companyRegion).trim(),
      }
    : null;
  const vatLabel = seatCountry === "RO" ? t.vatId : t.vatIdAbroad;

  const mailto = () => {
    const order = lines.map((l) => `${l.qty} x ${l.name}${l.detail ? ` (${l.detail})` : ""} - ${formatLei(l.qty * l.price, locale)}`).join("\n");
    const who = [
      `${data.firstName} ${data.lastName}`,
      data.email,
      data.phone,
      `${data.address}, ${data.postcode} ${data.city}${data.region ? `, ${data.region}` : ""}, ${countryName}`,
      company
        ? `${t.invoice}: ${[company.name, `${vatLabel} ${company.vatId}`, company.regNo, company.address, company.city, company.region, nameOf(company.country)].filter(Boolean).join(", ")}`
        : `${t.invoice}: ${t.person}`,
      `${t.payment}: ${method === "cod" ? t.cod : t.card}`,
      data.note ? `${t.note}: ${data.note}` : "",
    ].filter(Boolean);
    const body = `${order}\n${t.subtotal}: ${formatLei(subtotal, locale)}${code && discount ? `\n${t.discount} (${code.code}): -${formatLei(discount, locale)}` : ""}\n${t.shipping}: ${deliveryText}\n\n${who.join("\n")}`;
    return `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(t.mailSubject)}&body=${encodeURIComponent(body)}`;
  };

  const send = async () => {
    setStatus("sending");
    const { email, phone, country, firstName, lastName, address, city, region, postcode, note, terms } = data;
    const buyer = { email, phone, country, firstName, lastName, address, city, region, postcode, payment: method, note, terms };
    const body = JSON.stringify({ ...buyer, company, locale, total, ...(code && discount ? { code: code.code } : {}), lines: lines.map(({ handle, qty, picks }) => ({ handle, qty, picks })) });
    // The same order sent again (a lost answer, a second press) keeps its id, so the server saves it once.
    if (request.current?.body !== body) request.current = { id: crypto.randomUUID(), body };
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const res = await fetch(`${base}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(body), requestId: request.current.id }),
      });
      if (res.status === 409) {
        const { error } = await res.json().catch(() => ({}));
        if (error !== "code") return setStatus("changed");
        setCode(null);
        return setStatus("code");
      }
      if (!res.ok) throw new Error(String(res.status));
      const answer: { number: number; pay?: string } = await res.json();
      if (answer.pay) {
        try {
          sessionStorage.setItem(DRAFT, JSON.stringify({ data, code, request: request.current } satisfies Draft));
        } catch {
          // Without storage the payment still works; only the form is empty if they come back.
        }
        window.location.assign(answer.pay);
        return;
      }
      setSentTo(data.email.trim());
      setNumber(String(answer.number));
      clearCart();
      setStatus("done");
      toTop();
    } catch {
      setStatus("error");
    }
  };

  // The server says what a code is worth; the total here follows the cart, and the order is counted again when it is placed.
  const applyCode = async () => {
    if (!typedCode?.trim() || codeState === "checking") return;
    setCodeState("checking");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: typedCode }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { code: found }: { code: Code | null } = await res.json();
      if (!found) return setCodeState("wrong");
      setCode(found);
      setTypedCode(null);
      setCodeState("idle");
      setStatus((st) => (st === "code" ? "idle" : st));
    } catch {
      setCodeState("failed");
    }
  };

  // Shown under the order on wide screens and in the payment step on phones, where the order is folded away.
  const codeBox = (where: "wide" | "narrow") => {
    const err = codeState === "wrong" ? t.codeWrong : codeState === "failed" ? t.codeFailed : undefined;
    return (
      <div className={s.code} data-where={where}>
        {code ? (
          <>
            <p className={s.codeOn}>
              <span className={s.codeName}>{code.code}</span>
              <button type="button" className={s.edit} onClick={() => setCode(null)}>
                {t.codeRemove}
              </button>
            </p>
            {!discount && <p className={s.hint}>{t.codeMin.replace("{min}", formatLei(codeFrom(code), locale))}</p>}
          </>
        ) : typedCode === null ? (
          <button type="button" className={s.edit} onClick={() => setTypedCode("")}>
            {t.codeAsk}
          </button>
        ) : (
          <div className={s.field}>
            <label htmlFor={`c-code-${where}`}>{t.codeLabel}</label>
            <span className={s.codeRow}>
              <input
                id={`c-code-${where}`}
                autoFocus // the other copy of this field is not displayed, so it cannot take the focus
                value={typedCode}
                maxLength={30}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                onChange={(e) => {
                  setTypedCode(e.target.value);
                  setCodeState("idle");
                }}
                onBlur={() => codeState === "idle" && applyCode()} // typed and left: nobody pays the full price for a missed button
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault(); // not the step's own button
                  applyCode();
                }}
                aria-invalid={err ? true : undefined}
                aria-describedby={err ? `c-code-${where}-err` : undefined}
              />
              <button type="button" className={s.codeApply} onClick={applyCode} disabled={codeState === "checking"}>
                {t.codeApply}
              </button>
            </span>
            {err && (
              <p id={`c-code-${where}-err`} className={s.error} role="alert">
                {err}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  // A text field with its label, hint and error; a small tick appears once it has been filled in correctly.
  const field = (key: TextKey, opts: { label?: string; type?: string; auto?: string; hint?: string; optional?: boolean; wide?: boolean; inputMode?: "tel" | "email" } = {}) => {
    const id = `c-${key}`;
    const err = shown(key);
    const describedBy = [opts.hint && `${id}-hint`, err && `${id}-err`].filter(Boolean).join(" ") || undefined;
    return (
      <div className={`${s.field} ${opts.wide ? s.wide : ""}`}>
        <label htmlFor={id}>
          {opts.label ?? t[key as Exclude<TextKey, "companyCity" | "companyRegion">]}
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

  const countrySelect = (key: "country" | "companyCountry", auto: string) => (
    <div className={`${s.field} ${s.wide}`}>
      <label htmlFor={`c-${key}`}>{t.country}</label>
      <select id={`c-${key}`} className={s.select} value={data[key]} onChange={(e) => set(key, e.target.value)} autoComplete={auto}>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );

  // Romania picks its county from a list; elsewhere it is a text field.
  const regionField = (key: "region" | "companyRegion", country: string, auto: string) => {
    if (country !== "RO") return field(key, { label: t.region, auto, optional: !needsRegion(country) });
    const id = `c-${key}`;
    const err = shown(key);
    return (
      <div className={s.field}>
        <label htmlFor={id}>{t.county}</label>
        <select
          id={id}
          className={s.select}
          value={data[key]}
          onChange={(e) => set(key, e.target.value)}
          onBlur={() => touch(key)}
          autoComplete={auto}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${id}-err` : undefined}
          data-empty={!data[key] || undefined}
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
          <p className={s.lead}>{t.doneNumber.replace("{number}", number)}</p>
          {sentTo && <p className={s.lead}>{t.doneText.replace("{email}", sentTo)}</p>}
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
        <legend className={s.srOnly}>{t.invoice}</legend>
        <label className={s.check}>
          <input type="checkbox" checked={data.company} onChange={(e) => set("company", e.target.checked)} />
          <span className={s.choiceText}>
            <span className={s.choiceTitle}>{t.buyAsCompany}</span>
            <span className={s.choiceNote}>{t.companyNote}</span>
          </span>
        </label>
        <div className={s.fold} data-open={data.company} inert={!data.company}>
          <div className={s.foldClip}>
            <div className={s.fields}>
              {field("companyName", { auto: "organization", wide: true })}
              {field("vatId", { label: vatLabel, hint: seatCountry === "RO" ? t.vatIdHint : undefined })}
              {field("regNo", { optional: true, hint: seatCountry === "RO" ? t.regNoHint : undefined })}
              <label className={`${s.check} ${s.wide}`}>
                <input
                  type="checkbox"
                  checked={data.sameSeat}
                  onChange={(e) => {
                    if (!e.target.checked) set("companyCountry", data.country);
                    set("sameSeat", e.target.checked);
                  }}
                />
                <span>{t.sameSeat}</span>
              </label>
              {!data.sameSeat && (
                <>
                  {countrySelect("companyCountry", "billing country")}
                  {field("companyAddress", { auto: "billing street-address", wide: true })}
                  {field("companyCity", { label: t.city, auto: "billing address-level2" })}
                  {regionField("companyRegion", data.companyCountry, "billing address-level1")}
                </>
              )}
            </div>
          </div>
        </div>
      </fieldset>
      <fieldset className={s.group}>
        <legend className={s.groupTitle}>{t.delivery}</legend>
        <div className={s.fields}>
          {countrySelect("country", "country")}
          {field("firstName", { auto: "given-name" })}
          {field("lastName", { auto: "family-name" })}
          {field("address", { auto: "street-address", hint: t.addressHint, wide: true })}
          {field("city", { auto: "address-level2" })}
          {regionField("region", data.country, "address-level1")}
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
            .filter((v) => v === "card" || cod)
            .map((v) => (
              <label key={v} className={s.choice}>
                <input type="radio" name="payment" value={v} checked={method === v} onChange={() => set("payment", v)} />
                <span className={s.choiceText}>
                  <span className={s.choiceTitle}>{v === "cod" ? t.cod : t.card}</span>
                  <span className={s.choiceNote}>{v === "cod" ? t.codText : t.cardText}</span>
                </span>
                {v === "card" && <PayMarks className={s.marks} />}
              </label>
            ))}
        </div>
        {!cod && (
          <p className={s.hint}>
            {codCountry(data.country) && settings.codMax !== null ? t.codMax.replace("{max}", formatLei(settings.codMax, locale)) : t.codOnlyRo}
          </p>
        )}
        {delivery === null && <p className={s.hint}>{t.quoteFirst}</p>}
      </fieldset>
      <div className={s.field}>
        <label htmlFor="c-note">
          {t.note}
          <span className={s.optional}> ({t.optional})</span>
        </label>
        <input id="c-note" type="text" value={data.note} onChange={(e) => set("note", e.target.value)} />
      </div>
      {codeBox("narrow")}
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
      {status === "changed" && (
        <div className={s.alert} role="alert">
          <p className={s.alertTitle}>{t.changedTitle}</p>
          <p>{t.changedText}</p>
          <button type="button" className={s.edit} onClick={() => window.location.reload()}>
            {t.changedReload}
          </button>
        </div>
      )}
      {status === "code" && (
        <div className={s.alert} role="alert">
          <p className={s.alertTitle}>{t.codeGoneTitle}</p>
          <p>{t.codeGoneText}</p>
        </div>
      )}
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
      `${t.invoice}: ${company ? `${company.name}, ${vatLabel} ${company.vatId}` : t.person}`,
    ],
    payment: [
      method === "cod" ? t.cod : t.card,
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
  const heroLine = lines.find((l) => l.key === hero) ?? [...lines].sort((a, b) => b.price - a.price)[0];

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
        <span className={s.summaryToggleTotal}>{formatLei(total, locale)}</span>
      </button>
      <div id="checkout-summary" className={s.summaryWrap}>
        <div className={s.summaryClip}>
          <div className={s.summaryBody}>
            <div className={s.hero}>
              <Image
                key={heroLine.key}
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
                      key={l.key}
                      type="button"
                      className={s.thumb}
                      aria-label={`${t.view}: ${l.name}${l.detail ? `, ${l.detail}` : ""}`}
                      aria-pressed={l.key === heroLine.key}
                      onClick={() => setHero(l.key)}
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
                  <li key={l.key}>
                    <span>
                      {l.name} <span className={s.qty}>× {l.qty}</span>
                      {l.detail && (
                        <span className={s.picked}>
                          <Formula text={l.detail} />
                        </span>
                      )}
                    </span>
                    <span className={s.itemTotal}>{formatLei(l.qty * l.price, locale)}</span>
                  </li>
                ))}
              </ul>
              {codeBox("wide")}
              <dl className={s.totals}>
                <div>
                  <dt>{t.subtotal}</dt>
                  <dd>{formatLei(subtotal, locale)}</dd>
                </div>
                {discount > 0 && (
                  <div>
                    <dt>{t.discount}</dt>
                    <dd>−{formatLei(discount, locale)}</dd>
                  </div>
                )}
                <div>
                  <dt>{t.shipping}</dt>
                  <dd className={delivery === null ? s.pending : undefined}>{deliveryText}</dd>
                </div>
                <div className={s.grand}>
                  <dt>{t.total}</dt>
                  <dd>{formatLei(total, locale)}</dd>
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
          {status === "unpaid" && (
            <div className={s.alert} role="status">
              <p className={s.alertTitle}>{t.unpaidTitle}</p>
              <p>{t.unpaidText}</p>
            </div>
          )}
          {STEPS.map((name, i) => card(name, i))}
        </form>
      </div>
    </div>
  );
}
