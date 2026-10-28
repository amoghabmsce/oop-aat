/**
 * Utility to verify whether an email address is listed in ADMIN_EMAILS
 */
export const isEmailAdmin = (email) => {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .toLowerCase()
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase().trim());
};

/**
 * Synchronize user role with current ADMIN_EMAILS whitelist.
 * Automatically promotes whitelisted accounts to 'admin'
 * and demotes non-whitelisted accounts from 'admin' to 'student'.
 */
export const syncUserRole = async (user) => {
  if (!user || !user.email) return user;
  const isAdmin = isEmailAdmin(user.email);
  if (isAdmin && user.role !== 'admin') {
    user.role = 'admin';
    await user.save();
  } else if (!isAdmin && user.role === 'admin') {
    user.role = 'student';
    await user.save();
  }
  return user;
};

