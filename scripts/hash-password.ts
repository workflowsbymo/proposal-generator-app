import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.error('Usage: npm run hash-password -- "your-password"');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);

// The $ signs must be escaped, or .env variable expansion eats the whole hash
// and login silently reports "not configured".
console.log("\nAdd this to your .env file (the \\$ escapes are required):\n");
console.log(`ADMIN_PASSWORD_HASH="${hash.replace(/\$/g, "\\$")}"\n`);
