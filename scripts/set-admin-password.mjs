import { createClient } from "@supabase/supabase-js";
import { emitKeypressEvents } from "node:readline";
import { fileURLToPath } from "node:url";

const ADMIN_USER_ID = "6b502c36-9219-426e-a339-4399226e1541";

// Raw terminal input prevents echoing secrets or adding them to shell history.
function readPassword(label) {
  const input = process.stdin;
  const output = process.stdout;
  return new Promise((resolve, reject) => {
    let password = "";
    const previousRawMode = Boolean(input.isRaw);
    const cleanup = () => {
      input.removeListener("keypress", onKey);
      input.removeListener("end", onEnd);
      input.removeListener("error", onEnd);
      input.setRawMode(previousRawMode);
      input.pause();
      output.write("\n");
    };
    const onEnd = () => {
      password = "";
      cleanup();
      reject(new Error("INPUT_CANCELLED"));
    };
    const onKey = (text, key = {}) => {
      if (key.ctrl && (key.name === "c" || key.name === "d")) {
        onEnd();
      } else if (key.name === "return" || key.name === "enter") {
        cleanup();
        resolve(password);
        password = "";
      } else if (key.name === "backspace") {
        password = Array.from(password).slice(0, -1).join("");
      } else if (key.ctrl && key.name === "u") {
        password = "";
      } else if (text && !key.ctrl && !key.meta && !/[\u0000-\u001f\u007f-\u009f]/u.test(text)) {
        password += text;
      }
    };
    emitKeypressEvents(input);
    input.setRawMode(true);
    input.on("keypress", onKey);
    input.once("end", onEnd);
    input.once("error", onEnd);
    output.write(label);
    input.resume();
  });
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.error("Run this script in an interactive terminal. Piped passwords are not accepted.");
    process.exitCode = 1;
    return;
  }
  try {
    process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));
  } catch {
    console.error("Could not load .env.local. Check that the file exists and is readable.");
    process.exitCode = 1;
    return;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.");
    process.exitCode = 1;
    return;
  }
  try {
    if (new URL(url).protocol !== "https:") throw new Error("HTTPS_REQUIRED");
  } catch {
    console.error("NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS URL.");
    process.exitCode = 1;
    return;
  }

  let password = "";
  let confirmation = "";
  try {
    password = await readPassword("Enter new admin password (at least 14 characters; input hidden): ");
    if (Array.from(password).length < 14) {
      console.error("Password must contain at least 14 characters. No changes were made.");
      process.exitCode = 1;
      return;
    }
    confirmation = await readPassword("Confirm new admin password (input hidden): ");
    if (password !== confirmation) {
      console.error("Passwords do not match. No changes were made.");
      process.exitCode = 1;
      return;
    }
    // This standalone Node script is never imported into browser code.
    const supabase = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await supabase.auth.admin.updateUserById(ADMIN_USER_ID, { password });
    if (error || data.user?.id !== ADMIN_USER_ID) {
      console.error("Admin password update could not be confirmed. Check Supabase configuration and password policy.");
      process.exitCode = 1;
      return;
    }
    console.log("Admin password updated successfully.");
  } catch {
    // Never log provider errors: they may contain request details or credentials.
    console.error("Password setup cancelled or failed. No success was confirmed.");
    process.exitCode = 1;
  } finally {
    password = "";
    confirmation = "";
  }
}

await main();
