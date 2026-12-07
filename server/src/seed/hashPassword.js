import { hashPassword } from '../utils/auth.js';

const plain = process.argv[2];

if (!plain) {
  console.error('Usage: node server/src/seed/hashPassword.js "<your-admin-password>"');
  process.exit(1);
}

const hash = hashPassword(plain);
console.log('\nGenerated ADMIN_PASSWORD_HASH (scrypt):\n');
console.log(hash);
console.log('');
