/** O listare e "promovată" doar cât timp boost_until e în viitor — nicio acțiune manuală la expirare. */
export function isBoosted(boostUntil: string | null | undefined): boolean {
  return !!boostUntil && new Date(boostUntil).getTime() > Date.now();
}
