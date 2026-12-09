const form = document.querySelector("form");
const button = form.querySelector("button");
const alertBox = document.querySelector("[role=alert]");
const done = document.querySelector("#done");

const messages = {
  INVALID_EMAIL_OR_PASSWORD: "The email or password is wrong.",
  INVITE_REQUIRED:
    "This invite code doesn't match the email, or it has expired.",
  USER_ALREADY_EXISTS: "This email already has an account. Sign in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "This email already has an account. Sign in instead.",
  PASSWORD_TOO_SHORT: "The password needs at least 12 characters.",
  INVALID_TOKEN:
    "This link has expired or was already used. Ask for a new one.",
};

// Codes arrive after the #. Take them out of the address bar once read.
const fragment = new URLSearchParams(location.hash.slice(1));
if (location.hash) {
  history.replaceState(null, "", location.pathname + location.search);
}
for (const [name, value] of fragment) {
  const input = form.elements.namedItem(name);
  if (input) input.value = value;
}

// Keep the app's signed request when moving between the pages.
for (const link of document.querySelectorAll("a[data-keep-query]")) {
  link.search = location.search;
}

/** The part of the address that Better Auth signed, as its own client sends. */
const signedRequest = () => {
  const params = new URLSearchParams(location.search);
  const names = new Set(params.getAll("ba_param"));
  if (!params.has("sig") || names.size === 0) return undefined;
  const signed = [...params].filter(
    ([name]) => name === "sig" || name === "ba_param" || names.has(name),
  );
  return new URLSearchParams(signed).toString();
};

const showError = (message) => {
  alertBox.textContent = message;
  alertBox.hidden = false;
};

const finish = (url) => {
  form.hidden = true;
  for (const element of document.querySelectorAll("[data-before]")) {
    element.hidden = true;
  }
  done.hidden = false;
  if (url) {
    const link = done.querySelector("a");
    if (link) link.href = url;
    location.href = url;
  }
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  alertBox.hidden = true;
  button.disabled = true;
  const { confirmation, ...fields } = Object.fromEntries(new FormData(form));
  try {
    if (confirmation !== undefined && confirmation !== fields.newPassword) {
      showError("The passwords don't match.");
      return;
    }
    const request = signedRequest();
    const response = await fetch(form.getAttribute("action"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...fields,
        ...(request && { oauth_query: request }),
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok) {
      finish(result.url);
    } else if (response.status === 429) {
      showError("Too many attempts. Wait a minute, then try again.");
    } else if (result.error === "invalid_signature") {
      showError("This page has expired. Go back to Mumble and sign in again.");
    } else {
      showError(
        messages[result.code] ??
          result.message ??
          "Something went wrong. Try again.",
      );
    }
  } catch {
    showError("Couldn't reach Mumble. Check your connection and try again.");
  } finally {
    button.disabled = false;
  }
});
