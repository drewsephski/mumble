import { readFileSync } from "node:fs";
import { Hono } from "hono";
import { html } from "hono/html";
import { MIN_PASSWORD_LENGTH } from "./auth.ts";

type Markup = ReturnType<typeof html>;

const asset = (name: string) =>
  readFileSync(new URL(`../public/${name}`, import.meta.url), "utf8");
const style = asset("style.css");
const script = asset("account.js");

/** `account.js` drives the form of a page; a page without one leaves it out. */
const page = (title: string, body: Markup, hasForm = true) =>
  html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>${title} · Mumble</title>
        <link rel="stylesheet" href="/style.css" />
        ${hasForm && html`<script src="/account.js" type="module"></script>`}
      </head>
      <body>
        <main>${body}</main>
      </body>
    </html>`;

const emailField = html`<label>
  Email
  <input name="email" type="email" autocomplete="username" required />
</label>`;

const newPasswordField = (name: string) =>
  html`<label>
    Password
    <input
      name="${name}"
      type="password"
      autocomplete="new-password"
      minlength="${MIN_PASSWORD_LENGTH}"
      maxlength="128"
      aria-describedby="password-hint"
      required
    />
    <small id="password-hint">At least ${MIN_PASSWORD_LENGTH} characters</small>
  </label>`;

const submit = (label: string) =>
  html`<p role="alert" hidden></p>
    <button type="submit">${label}</button>`;

const signedIn = html`<div id="done" hidden>
  <h1>You're signed in</h1>
  <p>
    You can close this page. If Mumble didn't open,
    <a href="#">open it now</a>.
  </p>
</div>`;

export const pages = new Hono();

pages.get("/style.css", (c) =>
  c.body(style, 200, { "Content-Type": "text/css; charset=utf-8" }),
);
pages.get("/account.js", (c) =>
  c.body(script, 200, { "Content-Type": "text/javascript; charset=utf-8" }),
);

pages.get("/sign-in", (c) => {
  // Signing in only makes sense when the app asked for it.
  if (!c.req.query("sig")) {
    return c.html(
      page(
        "Sign in",
        html`<h1>Sign in from the app</h1>
          <p>Open Mumble on your computer and choose Sign in there.</p>`,
        false,
      ),
    );
  }
  return c.html(
    page(
      "Sign in",
      html`<div data-before>
          <h1>Sign in to Mumble</h1>
          <p>Dictation runs on Mumble Cloud once you sign in.</p>
        </div>
        <form action="/api/auth/sign-in/email" method="post">
          ${emailField}
          <label>
            Password
            <input
              name="password"
              type="password"
              autocomplete="current-password"
              required
            />
          </label>
          ${submit("Sign in")}
        </form>
        <p data-before>
          Have an invite?
          <a href="/sign-up" data-keep-query>Create an account</a>
        </p>
        ${signedIn}`,
    ),
  );
});

pages.get("/sign-up", (c) => {
  const fromApp = !!c.req.query("sig");
  return c.html(
    page(
      "Create an account",
      html`<div data-before>
          <h1>Create your account</h1>
          <p>You need the invite you were sent.</p>
        </div>
        <form action="/api/auth/sign-up/email" method="post">
          <label>
            Invite code
            <input name="invite" autocomplete="off" required />
          </label>
          <label>
            Name
            <input name="name" autocomplete="name" maxlength="100" required />
          </label>
          ${emailField} ${newPasswordField("password")}
          ${submit("Create account")}
        </form>
        ${fromApp
          ? html`<p data-before>
                Already have an account?
                <a href="/sign-in" data-keep-query>Sign in</a>
              </p>
              ${signedIn}`
          : html`<div id="done" hidden>
              <h1>Your account is ready</h1>
              <p>Open Mumble on your computer and choose Sign in.</p>
            </div>`}`,
    ),
  );
});

pages.get("/reset-password", (c) =>
  c.html(
    page(
      "New password",
      html`<div data-before>
          <h1>Choose a new password</h1>
          <p>This signs you out of Mumble on all your computers.</p>
        </div>
        <form action="/api/auth/reset-password" method="post">
          <input name="token" type="hidden" />
          ${newPasswordField("newPassword")}
          <label>
            Repeat the password
            <input
              name="confirmation"
              type="password"
              autocomplete="new-password"
              required
            />
          </label>
          ${submit("Save password")}
        </form>
        <div id="done" hidden>
          <h1>Password saved</h1>
          <p>Open Mumble on your computer and choose Sign in.</p>
        </div>`,
    ),
  ),
);
