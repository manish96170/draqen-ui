/** Joins the truthy class names. @param {...(string | false | null | undefined)} names @returns {string} */
export const cx = (...names) => names.filter(Boolean).join(' ');
