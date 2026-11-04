export function matchesAllowedEmailDomain(
  email,
  allowedDomainsSetting = process.env.ALLOWED_EMAIL_DOMAIN || 'college.edu'
) {
  const normalizedEmail = String(email || '')
    .trim()
    .toLowerCase();
  const allowedDomains = String(allowedDomainsSetting)
    .toLowerCase()
    .split(',')
    .map((domain) => domain.trim().replace(/^@/, ''))
    .filter(Boolean);

  return allowedDomains.some((domain) => normalizedEmail.endsWith(`@${domain}`));
}
