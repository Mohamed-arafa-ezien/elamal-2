// Passwords are never stored in plain text. Each password is stored as a
// salted SHA-256 hash. Note: this is still a front-end-only app, so this
// protects stored passwords from casual exposure but is not a substitute
// for a real back-end with server-side authentication.
export const hashPassword = async (password, salt) => {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
};

export const createPasswordRecord = async (password) => {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const passwordSalt = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');
  const passwordHash = await hashPassword(password, passwordSalt);
  return { passwordHash, passwordSalt };
};

export const verifyPassword = async (user, password) => {
  if (user.passwordHash && user.passwordSalt) {
    return (await hashPassword(password, user.passwordSalt)) === user.passwordHash;
  }
  // Legacy plain-text record from an older version; upgraded on login.
  return user.password === password;
};

export const MIN_PASSWORD_LENGTH = 8;
