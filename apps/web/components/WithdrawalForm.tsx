"use client";

import { useRef, useState, type FormEvent } from "react";
import type { WithdrawalContent } from "@/lib/content";
import type { Locale } from "@/lib/i18n";
import { Arrow } from "./Icons";
import s from "./WithdrawalForm.module.css";

type Data = { name: string; email: string; order: string; scope: "all" | "some"; items: string; iban: string; note: string };
type Step = "form" | "review" | "sending" | "done" | "error";

const empty: Data = { name: "", email: "", order: "", scope: "all", items: "", iban: "", note: "" };
const tag: Record<Locale, string> = { ro: "ro-RO", en: "en-GB", it: "it-IT" };
const SHOP_EMAIL = "contact@plasmathor.ro";

// The online withdrawal function: fill in, review, "confirm withdrawal". The store's server answers
// POST /api/withdrawal and e-mails the acknowledgement (content, date and time) on a durable medium.
// If that fails, the same declaration goes out as a ready-made e-mail, so the deadline is never lost.
export function WithdrawalForm({ t, locale }: { t: WithdrawalContent["form"]; locale: Locale }) {
  const [data, setData] = useState<Data>(empty);
  const [step, setStep] = useState<Step>("form");
  const [errors, setErrors] = useState<Partial<Record<keyof Data, boolean>>>({});
  const [sentAt, setSentAt] = useState<Date | null>(null);
  const top = useRef<HTMLDivElement>(null);

  const set = (key: keyof Data) => (e: { target: { value: string } }) => {
    setData((d) => ({ ...d, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: false }));
  };

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const toReview = (e: FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {
      name: !data.name.trim(),
      email: !/^\S+@\S+\.\S+$/.test(data.email.trim()),
      order: !data.order.trim(),
      items: data.scope === "some" && !data.items.trim(),
    };
    setErrors(er);
    const first = (Object.keys(er) as (keyof Data)[]).find((k) => er[k]);
    if (first) {
      document.getElementById(`w-${first}`)?.focus();
      return;
    }
    setStep("review");
    scrollTop();
  };

  const lines = [
    [t.name, data.name],
    [t.email, data.email],
    [t.order, data.order],
    [t.scope, data.scope === "all" ? t.scopeAll : `${t.scopeSome}: ${data.items}`],
    ...(data.iban.trim() ? [[t.iban, data.iban]] : []),
    ...(data.note.trim() ? [[t.note, data.note]] : []),
  ];

  const confirm = async () => {
    const now = new Date();
    setSentAt(now);
    setStep("sending");
    try {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const res = await fetch(`${base}/api/withdrawal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, locale, sentAt: now.toISOString() }),
      });
      setStep(res.ok ? "done" : "error");
    } catch {
      setStep("error");
    }
    scrollTop();
  };

  const when = sentAt
    ? new Intl.DateTimeFormat(tag[locale], { dateStyle: "long", timeStyle: "short" }).format(sentAt)
    : "";
  const mailto = `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(`${t.mailSubject} ${data.order}`)}&body=${encodeURIComponent(
    `${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n${when}`
  )}`;

  const field = (key: "name" | "email" | "order", type = "text", hint?: string, auto?: string) => (
    <div className={s.field}>
      <label htmlFor={`w-${key}`}>{t[key]}</label>
      <input
        id={`w-${key}`}
        type={type}
        value={data[key]}
        onChange={set(key)}
        autoComplete={auto}
        aria-invalid={errors[key] || undefined}
        aria-describedby={[hint && `w-${key}-hint`, errors[key] && `w-${key}-err`].filter(Boolean).join(" ") || undefined}
      />
      {hint && (
        <p id={`w-${key}-hint`} className={s.hint}>
          {hint}
        </p>
      )}
      {errors[key] && (
        <p id={`w-${key}-err`} className={s.error}>
          {t.required}
        </p>
      )}
    </div>
  );

  return (
    <div ref={top} className={s.box}>
      {step === "form" && (
        <form onSubmit={toReview} noValidate>
          <h2 className={s.boxTitle}>{t.title}</h2>
          {field("name", "text", undefined, "name")}
          {field("email", "email", t.emailHint, "email")}
          {field("order", "text", t.orderHint, "off")}

          <fieldset className={s.field}>
            <legend>{t.scope}</legend>
            {(["all", "some"] as const).map((v) => (
              <label key={v} className={s.radio}>
                <input type="radio" name="scope" value={v} checked={data.scope === v} onChange={set("scope")} />
                {v === "all" ? t.scopeAll : t.scopeSome}
              </label>
            ))}
          </fieldset>

          {data.scope === "some" && (
            <div className={s.field}>
              <label htmlFor="w-items">{t.items}</label>
              <textarea
                id="w-items"
                rows={3}
                value={data.items}
                onChange={set("items")}
                aria-invalid={errors.items || undefined}
                aria-describedby={errors.items ? "w-items-hint w-items-err" : "w-items-hint"}
              />
              <p id="w-items-hint" className={s.hint}>
                {t.itemsHint}
              </p>
              {errors.items && (
                <p id="w-items-err" className={s.error}>
                  {t.required}
                </p>
              )}
            </div>
          )}

          <div className={s.field}>
            <label htmlFor="w-iban">
              {t.iban} <span className={s.optional}>({t.optional})</span>
            </label>
            <input id="w-iban" type="text" value={data.iban} onChange={set("iban")} aria-describedby="w-iban-hint" />
            <p id="w-iban-hint" className={s.hint}>
              {t.ibanHint}
            </p>
          </div>

          <div className={s.field}>
            <label htmlFor="w-note">
              {t.note} <span className={s.optional}>({t.optional})</span>
            </label>
            <textarea id="w-note" rows={3} value={data.note} onChange={set("note")} aria-describedby="w-note-hint" />
            <p id="w-note-hint" className={s.hint}>
              {t.noteHint}
            </p>
          </div>

          <button type="submit" className={s.button}>
            {t.review}
            <Arrow />
          </button>
        </form>
      )}

      {(step === "review" || step === "sending") && (
        <div>
          <h2 className={s.boxTitle}>{t.reviewTitle}</h2>
          <p className={s.lead}>{t.reviewText}</p>
          <dl className={s.summary}>
            {lines.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className={s.actions}>
            <button type="button" className={s.button} onClick={confirm} disabled={step === "sending"}>
              {step === "sending" ? t.sending : t.confirm}
            </button>
            <button type="button" className={s.textButton} onClick={() => setStep("form")} disabled={step === "sending"}>
              {t.edit}
            </button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div role="status">
          <h2 className={s.boxTitle}>{t.doneTitle}</h2>
          <p className={s.lead}>{t.doneText.replace("{date}", when).replace("{email}", data.email)}</p>
        </div>
      )}

      {step === "error" && (
        <div role="alert">
          <h2 className={s.boxTitle}>{t.errorTitle}</h2>
          <p className={s.lead}>{t.errorText}</p>
          <a href={mailto} className={s.button}>
            {t.errorMail}
            <Arrow />
          </a>
        </div>
      )}
    </div>
  );
}
